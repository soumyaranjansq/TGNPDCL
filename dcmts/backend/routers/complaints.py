from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel

from database import get_db
from models.case import Case, CaseEmployee, CaseStatus, CaseGravity
from models.employee import Employee
from models.user import User
from models.audit_log import AuditLog
from auth.jwt_handler import get_current_user
from auth.rbac import require_role
from services.file_handler import save_file
from models.notification import Notification

router = APIRouter(prefix="/complaints", tags=["Complaints"])


def generate_file_number(db: Session, year: int) -> str:
    count = db.query(Case).filter(Case.year == year).count()
    return f"DC/{year}/{str(count + 1).zfill(4)}"


@router.post("/register")
async def register_complaint(
    complaint_details: str = Form(...),
    circle_id: str = Form(...),
    employee_ids: str = Form(...),  # comma-separated employee DB IDs
    document: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Register a new disciplinary complaint."""
    if current_user.role not in ["disciplinary_authority", "gm", "circle_head"]:
        raise HTTPException(403, "Insufficient permissions")

    year = datetime.utcnow().year
    file_number = generate_file_number(db, year)

    doc_path = None
    if document:
        doc_path, _ = save_file(document, "complaints")

    case = Case(
        file_number=file_number,
        year=year,
        complaint_details=complaint_details,
        circle_id=circle_id,
        status=CaseStatus.REGISTERED,
        current_stage="Registered",
        complaint_doc_path=doc_path,
        created_by=current_user.id,
    )
    db.add(case)
    db.flush()

    # Link employees
    emp_id_list = [eid.strip() for eid in employee_ids.split(",") if eid.strip()]
    not_found = []
    for eid in emp_id_list:
        emp = db.query(Employee).filter(Employee.employee_id == eid).first()
        if not emp:
            not_found.append(eid)
            continue
        link = CaseEmployee(case_id=case.id, employee_id=emp.id)
        db.add(link)

    log = AuditLog(
        user_id=current_user.id,
        role=current_user.role,
        action="Complaint Registered",
        entity_type="case",
        entity_id=case.id,
        case_id=case.id,
        details=f"File No: {file_number}"
    )
    db.add(log)
    db.commit()
    db.refresh(case)

    # Notify CMD
    cmds = db.query(User).filter(User.role == "cmd").all()
    for cmd in cmds:
        notif = Notification(user_id=cmd.id, message=f"New disciplinary case {file_number} registered. Please review and assign.")
        db.add(notif)
    db.commit()

    return {
        "message": "Complaint registered successfully",
        "file_number": file_number,
        "case_id": case.id,
        "employees_not_found": not_found,
    }


@router.get("/")
def list_complaints(
    skip: int = Query(0),
    limit: int = Query(50),
    status: Optional[str] = Query(None),
    circle_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List complaints filtered by role."""
    query = db.query(Case).options(joinedload(Case.case_employees))

    if current_user.role == "employee":
        # Employee sees only their cases
        query = query.join(CaseEmployee).join(
            Employee, CaseEmployee.employee_id == Employee.id
        ).filter(Employee.id == current_user.employee_id)
    elif current_user.role in ["circle_head", "controlling_officer"]:
        query = query.filter(Case.circle_id == current_user.circle_id)
    elif current_user.role == "enquiry_officer":
        query = query.filter(Case.enquiry_officer_id == current_user.id)
    # cmd, gm, disciplinary_authority see all

    if status:
        query = query.filter(Case.status == status)
    if circle_id and current_user.role in ["cmd", "gm", "disciplinary_authority"]:
        query = query.filter(Case.circle_id == circle_id)

    total = query.count()
    cases = query.order_by(Case.created_at.desc()).offset(skip).limit(limit).all()

    result = []
    for c in cases:
        result.append({
            "id": c.id,
            "file_number": c.file_number,
            "status": c.status,
            "gravity": c.gravity,
            "circle_id": c.circle_id,
            "current_stage": c.current_stage,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "employee_count": len(c.case_employees),
        })
    return {"total": total, "cases": result}


@router.get("/{case_id}")
def get_complaint(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get full detail of a single case."""
    case = db.query(Case).options(
        joinedload(Case.case_employees).joinedload(CaseEmployee.employee),
        joinedload(Case.notices),
        joinedload(Case.enquiries),
        joinedload(Case.appeals),
        joinedload(Case.responses),
        joinedload(Case.undertakings),
        joinedload(Case.audit_logs),
    ).filter(Case.id == case_id).first()

    if not case:
        raise HTTPException(404, "Case not found")

    employees = [
        {"id": ce.employee.id, "employee_id": ce.employee.employee_id,
         "name": ce.employee.name, "designation": ce.employee.designation}
        for ce in case.case_employees
    ]

    notices = [
        {"id": n.id, "type": n.notice_type, "issue_date": n.issue_date.isoformat() if n.issue_date else None,
         "due_date": n.due_date.isoformat() if n.due_date else None,
         "acknowledged": n.acknowledgement_status}
        for n in sorted(case.notices, key=lambda x: x.created_at or datetime.min)
    ]

    audit_logs = [
        {"action": a.action, "role": a.role, "timestamp": a.timestamp.isoformat() if a.timestamp else None,
         "details": a.details}
        for a in sorted(case.audit_logs, key=lambda x: x.timestamp or datetime.min)
    ]

    return {
        "id": case.id,
        "file_number": case.file_number,
        "year": case.year,
        "complaint_details": case.complaint_details,
        "status": case.status,
        "gravity": case.gravity,
        "current_stage": case.current_stage,
        "circle_id": case.circle_id,
        "created_at": case.created_at.isoformat() if case.created_at else None,
        "updated_at": case.updated_at.isoformat() if case.updated_at else None,
        "employees": employees,
        "notices": notices,
        "has_enquiry": len(case.enquiries) > 0,
        "has_appeal": len(case.appeals) > 0,
        "undertaking_count": len(case.undertakings),
        "audit_logs": audit_logs,
    }


@router.put("/{case_id}/assign")
def assign_case(
    case_id: int,
    enquiry_officer_id: Optional[int] = None,
    controlling_officer_id: Optional[int] = None,
    assigned_to: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("cmd", "disciplinary_authority"))
):
    """CMD assigns enquiry officer / controlling officer."""
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(404, "Case not found")

    if enquiry_officer_id:
        case.enquiry_officer_id = enquiry_officer_id
        case.status = CaseStatus.UNDER_ENQUIRY
        case.current_stage = "Under Enquiry"
        
        notif = Notification(user_id=enquiry_officer_id, message=f"You have been appointed as Enquiry Officer for case {case.file_number}.")
        db.add(notif)

    if controlling_officer_id:
        case.controlling_officer_id = controlling_officer_id
    if assigned_to:
        case.assigned_to = assigned_to

    log = AuditLog(user_id=current_user.id, role=current_user.role,
                   action="Case Assigned", entity_type="case", entity_id=case.id, case_id=case.id)
    db.add(log)
    db.commit()
    return {"message": "Case assigned successfully"}

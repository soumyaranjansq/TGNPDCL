from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from database import get_db
from models.appeal import Appeal, AppealDecision
from models.case import Case, CaseStatus
from models.notice import Notice, NoticeType
from models.employee import Employee
from models.user import User
from models.audit_log import AuditLog
from auth.jwt_handler import get_current_user
from auth.rbac import require_role
from services.file_handler import save_file

router = APIRouter(prefix="/appeals", tags=["Appeals"])

APPEAL_WINDOW_DAYS = 90


@router.post("/{case_id}")
async def file_appeal(
    case_id: int,
    employee_id_str: str = Form(...),
    document: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(404, "Case not found")

    # Check window using FINAL_ORDER ack_date
    final_order = db.query(Notice).filter(
        Notice.case_id == case_id, 
        Notice.notice_type == NoticeType.FINAL_ORDER, 
        Notice.acknowledgement_status == True
    ).first()

    if not final_order or not final_order.ack_date:
        raise HTTPException(400, "Cannot file appeal: Final Order not served yet.")

    window_expires = final_order.ack_date + timedelta(days=APPEAL_WINDOW_DAYS)
    if window_expires < datetime.utcnow():
        raise HTTPException(400, "Appeal window has expired (90-day limit)")

    emp = db.query(Employee).filter(Employee.employee_id == employee_id_str).first()
    if not emp:
        raise HTTPException(404, "Employee not found")

    file_path = file_name = None
    if document:
        file_path, file_name = save_file(document, "appeals")

    window_expires = datetime.utcnow() + timedelta(days=APPEAL_WINDOW_DAYS)
    appeal = Appeal(
        case_id=case_id,
        filed_by=emp.id,
        file_path=file_path,
        file_name=file_name,
        window_expires_at=window_expires,
        authority_decision=AppealDecision.PENDING,
    )
    db.add(appeal)
    case.status = CaseStatus.APPEAL_PENDING
    case.current_stage = "Appeal Filed — Pending Decision"

    log = AuditLog(user_id=current_user.id, role=current_user.role,
                   action="Appeal Filed", entity_type="appeal", case_id=case_id)
    db.add(log)
    db.commit()
    return {
        "message": "Appeal filed successfully",
        "window_expires_at": window_expires.isoformat(),
        "days_remaining": APPEAL_WINDOW_DAYS,
    }


@router.get("/{case_id}")
def get_appeal(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    appeal = db.query(Appeal).filter(Appeal.case_id == case_id).order_by(Appeal.created_at.desc()).first()
    now = datetime.utcnow()
    
    final_order = db.query(Notice).filter(
        Notice.case_id == case_id, 
        Notice.notice_type == NoticeType.FINAL_ORDER, 
        Notice.acknowledgement_status == True
    ).first()

    window_expires_at = None
    days_remaining = None
    if final_order and final_order.ack_date:
        window_expires_at = final_order.ack_date + timedelta(days=APPEAL_WINDOW_DAYS)
        days_remaining = max(0, (window_expires_at.replace(tzinfo=None) - now).days)

    if not appeal:
        if not final_order:
            raise HTTPException(404, "No appeal found and final order not served yet")
        return {
            "id": None,
            "case_id": case_id,
            "window_expires_at": window_expires_at.isoformat() if window_expires_at else None,
            "days_remaining": days_remaining,
        }

    return {
        "id": appeal.id,
        "case_id": appeal.case_id,
        "appeal_date": appeal.appeal_date.isoformat() if appeal.appeal_date else None,
        "file_name": appeal.file_name,
        "authority_decision": appeal.authority_decision,
        "decision_date": appeal.decision_date.isoformat() if appeal.decision_date else None,
        "window_expires_at": appeal.window_expires_at.isoformat() if appeal.window_expires_at else None,
        "days_remaining": days_remaining,
        "remarks": appeal.remarks,
    }


@router.post("/{case_id}/decision")
async def appeal_decision(
    case_id: int,
    decision: str = Form(...),  # "accept" or "reject"
    remarks: Optional[str] = Form(None),
    modified_order: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("cmd", "gm", "disciplinary_authority"))
):
    appeal = db.query(Appeal).filter(Appeal.case_id == case_id).order_by(Appeal.created_at.desc()).first()
    if not appeal:
        raise HTTPException(404, "No appeal found")

    appeal.authority_decision = AppealDecision(decision)
    appeal.decision_date = datetime.utcnow()
    appeal.decided_by = current_user.id
    appeal.remarks = remarks

    if modified_order:
        path, fname = save_file(modified_order, "appeal_orders")
        appeal.modified_order_path = path
        appeal.modified_order_filename = fname

    case = db.query(Case).filter(Case.id == case_id).first()
    if decision == "accept":
        case.status = CaseStatus.APPEAL_ACCEPTED
        case.current_stage = "Appeal Accepted — Order Modified"
    else:
        case.status = CaseStatus.APPEAL_REJECTED
        case.current_stage = "Appeal Rejected — Original Order Confirmed"

    log = AuditLog(user_id=current_user.id, role=current_user.role,
                   action=f"Appeal Decision: {decision}", entity_type="appeal",
                   entity_id=appeal.id, case_id=case_id)
    db.add(log)
    db.commit()
    return {"message": f"Appeal decision recorded: {decision}"}

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from database import get_db
from models.undertaking import Undertaking
from models.employee import Employee
from models.user import User
from models.audit_log import AuditLog
from auth.jwt_handler import get_current_user
from auth.rbac import require_role
from services.file_handler import save_file

router = APIRouter(prefix="/undertakings", tags=["Undertakings"])


@router.post("/{case_id}")
async def upload_undertaking(
    case_id: int,
    employee_id_str: str = Form(...),
    month: int = Form(...),
    year: int = Form(...),
    document: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    emp = db.query(Employee).filter(Employee.employee_id == employee_id_str).first()
    if not emp:
        raise HTTPException(404, "Employee not found")

    file_path = file_name = None
    if document:
        file_path, file_name = save_file(document, "undertakings")

    undertaking = Undertaking(
        case_id=case_id,
        employee_id=emp.id,
        month=month,
        year=year,
        file_path=file_path,
        file_name=file_name,
    )
    db.add(undertaking)
    log = AuditLog(user_id=current_user.id, role=current_user.role,
                   action=f"Undertaking Uploaded ({month}/{year})",
                   entity_type="undertaking", case_id=case_id)
    db.add(log)
    db.commit()
    return {"message": "Undertaking uploaded successfully"}


@router.post("/{undertaking_id}/certify")
def certify_undertaking(
    undertaking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("controlling_officer", "cmd"))
):
    u = db.query(Undertaking).filter(Undertaking.id == undertaking_id).first()
    if not u:
        raise HTTPException(404, "Undertaking not found")
    u.co_certified = True
    u.certified_by = current_user.id
    u.certified_at = datetime.utcnow()
    log = AuditLog(user_id=current_user.id, role=current_user.role,
                   action="Undertaking Certified",
                   entity_type="undertaking", entity_id=undertaking_id, case_id=u.case_id)
    db.add(log)
    db.commit()
    return {"message": "Undertaking certified by CO"}


@router.get("/{case_id}")
def list_undertakings(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    undertakings = db.query(Undertaking).filter(Undertaking.case_id == case_id).all()
    return [
        {
            "id": u.id,
            "month": u.month,
            "year": u.year,
            "file_name": u.file_name,
            "co_certified": u.co_certified,
            "certified_at": u.certified_at.isoformat() if u.certified_at else None,
        }
        for u in undertakings
    ]

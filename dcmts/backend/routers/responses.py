from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from database import get_db
from models.response import Response
from models.employee import Employee
from models.case import Case, CaseStatus
from models.user import User
from models.audit_log import AuditLog
from auth.jwt_handler import get_current_user
from auth.rbac import require_role
from services.file_handler import save_file

router = APIRouter(prefix="/responses", tags=["Responses"])


@router.post("/{case_id}")
async def upload_response(
    case_id: int,
    employee_id_str: str = Form(...),  # employee_id string
    response_type: str = Form("explanation"),
    document: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(404, "Case not found")

    emp = db.query(Employee).filter(Employee.employee_id == employee_id_str).first()
    if not emp:
        raise HTTPException(404, "Employee not found")

    file_path = file_name = None
    if document:
        file_path, file_name = save_file(document, "responses")

    response = Response(
        case_id=case_id,
        employee_id=emp.id,
        response_type=response_type,
        file_path=file_path,
        file_name=file_name,
    )
    db.add(response)
    case.status = CaseStatus.AWAITING_RESPONSE
    case.current_stage = "Employee Response Received"

    log = AuditLog(user_id=current_user.id, role=current_user.role,
                   action=f"Employee Response Uploaded ({response_type})",
                   entity_type="response", case_id=case_id)
    db.add(log)
    db.commit()
    return {"message": "Response uploaded successfully"}


@router.get("/{case_id}")
def get_responses(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    responses = db.query(Response).filter(Response.case_id == case_id).all()
    return [
        {
            "id": r.id,
            "employee_id": r.employee_id,
            "response_type": r.response_type,
            "file_name": r.file_name,
            "submission_date": r.submission_date.isoformat() if r.submission_date else None,
        }
        for r in responses
    ]

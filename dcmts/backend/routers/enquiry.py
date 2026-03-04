from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from database import get_db
from models.enquiry import Enquiry, Verdict
from models.case import Case, CaseStatus, CaseGravity
from models.user import User
from models.audit_log import AuditLog
from auth.jwt_handler import get_current_user
from auth.rbac import require_role
from services.file_handler import save_file

router = APIRouter(prefix="/enquiry", tags=["Enquiry"])


@router.post("/{case_id}/report")
async def upload_enquiry_report(
    case_id: int,
    verdict: str = Form(...),  # "proved" or "not_proved"
    gravity: Optional[str] = Form(None),  # "minor" or "major" — required if proved
    findings: Optional[str] = Form(None),
    report: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("enquiry_officer", "cmd"))
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(404, "Case not found")

    report_path = None
    report_filename = None
    if report:
        report_path, report_filename = save_file(report, "enquiry_reports")

    enquiry = db.query(Enquiry).filter(Enquiry.case_id == case_id).first()
    if not enquiry:
        enquiry = Enquiry(case_id=case_id, officer_id=current_user.id)
        db.add(enquiry)

    enquiry.verdict = Verdict(verdict)
    enquiry.findings = findings
    enquiry.submission_date = datetime.utcnow()
    if report_path:
        enquiry.report_path = report_path
        enquiry.report_filename = report_filename

    if verdict == "not_proved":
        case.status = CaseStatus.CLOSED_NOT_PROVED
        case.current_stage = "Closed - Not Proved"
        case.gravity = None
    else:
        if not gravity:
            raise HTTPException(400, "Gravity (minor/major) required when verdict is proved")
        case.gravity = CaseGravity(gravity)
        case.status = CaseStatus.AWAITING_DA_DECISION
        case.current_stage = "Enquiry Proved — Awaiting DA Decision"

    log = AuditLog(
        user_id=current_user.id, role=current_user.role,
        action=f"Enquiry Report Submitted — Verdict: {verdict}",
        entity_type="enquiry", entity_id=enquiry.id, case_id=case_id
    )
    db.add(log)
    db.commit()
    return {"message": "Enquiry report uploaded successfully", "verdict": verdict, "gravity": gravity}


@router.get("/{case_id}")
def get_enquiry(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    enquiry = db.query(Enquiry).filter(Enquiry.case_id == case_id).first()
    if not enquiry:
        raise HTTPException(404, "No enquiry found for this case")
    return {
        "id": enquiry.id,
        "case_id": enquiry.case_id,
        "verdict": enquiry.verdict,
        "findings": enquiry.findings,
        "report_filename": enquiry.report_filename,
        "submission_date": enquiry.submission_date.isoformat() if enquiry.submission_date else None,
    }

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from database import get_db
from models.notice import Notice, NoticeType
from models.case import CaseStatus
from models.user import User
from models.audit_log import AuditLog
from auth.jwt_handler import get_current_user
from auth.rbac import require_role
from services.file_handler import save_file

router = APIRouter(prefix="/notices", tags=["Notices"])


@router.get("/{case_id}")
def get_notices(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notices = db.query(Notice).filter(Notice.case_id == case_id).order_by(Notice.issue_date).all()
    return [
        {
            "id": n.id,
            "notice_type": n.notice_type,
            "issue_date": n.issue_date.isoformat() if n.issue_date else None,
            "due_date": n.due_date.isoformat() if n.due_date else None,
            "acknowledgement_status": n.acknowledgement_status,
            "document_filename": n.document_filename,
            "ack_proof_filename": n.ack_proof_filename,
            "remarks": n.remarks,
        }
        for n in notices
    ]


@router.post("/{notice_id}/acknowledge")
async def acknowledge_notice(
    notice_id: int,
    proof: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("controlling_officer", "cmd", "disciplinary_authority"))
):
    notice = db.query(Notice).filter(Notice.id == notice_id).first()
    if not notice:
        raise HTTPException(404, "Notice not found")

    if proof:
        path, fname = save_file(proof, "ack_proofs")
        notice.ack_proof_path = path
        notice.ack_proof_filename = fname

    notice.acknowledgement_status = True
    notice.ack_date = datetime.utcnow()

    if notice.notice_type == NoticeType.FINAL_ORDER:
        notice.case.status = CaseStatus.FINAL_ORDER_SERVED
        notice.case.current_stage = "Final Order Served"

    log = AuditLog(
        user_id=current_user.id, role=current_user.role,
        action="Notice Acknowledged", entity_type="notice",
        entity_id=notice_id, case_id=notice.case_id
    )
    db.add(log)
    db.commit()
    return {"message": "Notice acknowledged successfully"}

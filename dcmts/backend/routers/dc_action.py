from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from database import get_db
from models.notice import Notice, NoticeType
from models.case import Case, CaseStatus
from models.concurrence_review import ConcurrenceReview, CommitteeDecision
from models.user import User
from models.audit_log import AuditLog
from auth.jwt_handler import get_current_user
from auth.rbac import require_role
from services.file_handler import save_file
from models.notification import Notification

router = APIRouter(prefix="/dc", tags=["DC Action"])


def _issue_notice(
    case_id: int,
    notice_type: NoticeType,
    new_status: CaseStatus,
    new_stage: str,
    doc: Optional[UploadFile],
    remarks: Optional[str],
    current_user: User,
    db: Session,
    due_days: int = 15
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(404, "Case not found")

    doc_path = doc_filename = None
    if doc:
        doc_path, doc_filename = save_file(doc, "dc_notices")

    due_date = datetime.utcnow() + timedelta(days=due_days)
    notice = Notice(
        case_id=case_id,
        notice_type=notice_type,
        due_date=due_date,
        served_by=current_user.id,
        document_path=doc_path,
        document_filename=doc_filename,
        remarks=remarks,
    )
    db.add(notice)

    case.status = new_status
    case.current_stage = new_stage

    if notice_type == NoticeType.FINAL_ORDER:
        if case.controlling_officer_id:
            notif_co = Notification(user_id=case.controlling_officer_id, message=f"Final Order issued for case {case.file_number}. Please serve to employee.")
            db.add(notif_co)
        for ce in case.case_employees:
            emp_user = db.query(User).filter(User.employee_id == ce.employee.id).first()
            if emp_user:
                notif_emp = Notification(user_id=emp_user.id, message=f"Final Order issued for your case {case.file_number}.")
                db.add(notif_emp)

    log = AuditLog(
        user_id=current_user.id, role=current_user.role,
        action=f"Notice Issued: {notice_type.value}",
        entity_type="notice", case_id=case_id
    )
    db.add(log)
    db.commit()
    return {"message": f"{notice_type.value} issued successfully", "due_date": due_date.isoformat()}


@router.post("/{case_id}/charge-memo")
async def issue_charge_memo(
    case_id: int,
    remarks: Optional[str] = Form(None),
    document: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("disciplinary_authority", "cmd"))
):
    return _issue_notice(case_id, NoticeType.CHARGE_MEMO, CaseStatus.CHARGE_MEMO_ISSUED,
                         "Charge Memo Issued", document, remarks, current_user, db, due_days=15)


@router.post("/{case_id}/show-cause")
async def issue_show_cause(
    case_id: int,
    remarks: Optional[str] = Form(None),
    document: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("disciplinary_authority", "cmd"))
):
    return _issue_notice(case_id, NoticeType.SHOW_CAUSE, CaseStatus.SHOW_CAUSE_ISSUED,
                         "Show Cause Notice Issued", document, remarks, current_user, db, due_days=15)


@router.post("/{case_id}/reminder")
async def issue_reminder(
    case_id: int,
    reminder_number: int = Form(...),  # 1, 2, or 3 (final opportunity)
    remarks: Optional[str] = Form(None),
    document: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("disciplinary_authority", "cmd", "controlling_officer"))
):
    if reminder_number == 1:
        ntype, nstatus, nstage = NoticeType.REMINDER_1, CaseStatus.REMINDER_1_ISSUED, "Reminder 1 Issued"
    elif reminder_number == 2:
        ntype, nstatus, nstage = NoticeType.REMINDER_2, CaseStatus.REMINDER_2_ISSUED, "Reminder 2 Issued"
    else:
        ntype, nstatus, nstage = NoticeType.FINAL_OPPORTUNITY, CaseStatus.FINAL_OPPORTUNITY_ISSUED, "Final Opportunity Issued"
    return _issue_notice(case_id, ntype, nstatus, nstage, document, remarks, current_user, db, due_days=15)


@router.post("/{case_id}/final-order")
async def issue_final_order(
    case_id: int,
    order_type: str = Form(...),  # "concurred", "modified", "exparte"
    remarks: Optional[str] = Form(None),
    document: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("disciplinary_authority", "cmd"))
):
    status_map = {
        "concurred": CaseStatus.FINAL_ORDER_ISSUED_CONCURRED,
        "modified": CaseStatus.FINAL_ORDER_ISSUED_MODIFIED,
        "exparte": CaseStatus.FINAL_ORDER_ISSUED_EXPARTE,
    }
    new_status = status_map.get(order_type, CaseStatus.FINAL_ORDER_ISSUED_CONCURRED)
    return _issue_notice(case_id, NoticeType.FINAL_ORDER, new_status,
                         f"Final Order Issued ({order_type})", document, remarks, current_user, db, due_days=90)


@router.post("/{case_id}/concurrence")
async def submit_for_concurrence(
    case_id: int,
    proposed_penalty: Optional[str] = Form(None),
    remarks: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("disciplinary_authority", "cmd"))
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(404, "Case not found")

    review = ConcurrenceReview(
        case_id=case_id,
        proposed_penalty=proposed_penalty,
    )
    db.add(review)
    case.status = CaseStatus.UNDER_CONCURRENCE_REVIEW
    case.current_stage = "Under Concurrence Committee Review"

    log = AuditLog(user_id=current_user.id, role=current_user.role,
                   action="Submitted for Concurrence Review", entity_type="case",
                   entity_id=case_id, case_id=case_id)
    db.add(log)
    db.commit()
    return {"message": "Case submitted for concurrence review"}


@router.post("/{case_id}/concurrence/decision")
async def concurrence_decision(
    case_id: int,
    decision: str = Form(...),  # "concur" or "modify"
    recommendation: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("concurrence_committee", "cmd"))
):
    review = db.query(ConcurrenceReview).filter(
        ConcurrenceReview.case_id == case_id
    ).order_by(ConcurrenceReview.created_at.desc()).first()
    if not review:
        raise HTTPException(404, "No concurrence review found for this case")

    review.committee_decision = CommitteeDecision(decision)
    review.recommendation = recommendation
    review.reviewed_by = current_user.id
    review.reviewed_at = datetime.utcnow()

    case = db.query(Case).filter(Case.id == case_id).first()
    if decision == "concur":
        case.status = CaseStatus.FINAL_ORDER_ISSUED_CONCURRED
        case.current_stage = "Concurrence Received — Ready for Final Order"
    else:
        case.status = CaseStatus.FINAL_ORDER_ISSUED_MODIFIED
        case.current_stage = "Concurrence Modified — Ready for Revised Final Order"

    log = AuditLog(user_id=current_user.id, role=current_user.role,
                   action=f"Concurrence Decision: {decision}",
                   entity_type="concurrence_review", case_id=case_id)
    db.add(log)
    db.commit()
    return {"message": f"Concurrence decision recorded: {decision}"}

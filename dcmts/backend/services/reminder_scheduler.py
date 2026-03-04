import logging
from datetime import datetime, timedelta
from apscheduler.schedulers.background import BackgroundScheduler

logger = logging.getLogger(__name__)
scheduler = BackgroundScheduler()


def check_reminder_deadlines():
    """
    Daily job: auto-escalates case status based on notice due dates.
    15 days since show cause → Reminder 1
    30 days → Reminder 2
    45 days → Final Opportunity
    Also checks appeal window expiry (90 days from final order served).
    """
    from database import SessionLocal
    from models.notice import Notice, NoticeType
    from models.case import Case, CaseStatus
    from models.audit_log import AuditLog

    db = SessionLocal()
    try:
        now = datetime.utcnow()

        # Auto-escalate show cause notices to reminders
        show_cause_notices = db.query(Notice).filter(
            Notice.notice_type == NoticeType.SHOW_CAUSE,
            Notice.acknowledgement_status == False
        ).all()

        for notice in show_cause_notices:
            if not notice.issue_date:
                continue
            days_elapsed = (now - notice.issue_date.replace(tzinfo=None)).days
            case = db.query(Case).filter(Case.id == notice.case_id).first()
            if not case:
                continue

            if days_elapsed >= 45 and case.status == CaseStatus.REMINDER_2_ISSUED:
                case.status = CaseStatus.FINAL_OPPORTUNITY_ISSUED
                case.current_stage = "Final Opportunity Issued (Auto)"
                log = AuditLog(action="Auto-escalated to Final Opportunity", entity_type="case",
                               entity_id=case.id, case_id=case.id,
                               details=f"Auto after {days_elapsed} days")
                db.add(log)
            elif days_elapsed >= 30 and case.status == CaseStatus.REMINDER_1_ISSUED:
                case.status = CaseStatus.REMINDER_2_ISSUED
                case.current_stage = "Reminder 2 Issued (Auto)"
                log = AuditLog(action="Auto-escalated to Reminder 2", entity_type="case",
                               entity_id=case.id, case_id=case.id,
                               details=f"Auto after {days_elapsed} days")
                db.add(log)
            elif days_elapsed >= 15 and case.status == CaseStatus.SHOW_CAUSE_ISSUED:
                case.status = CaseStatus.REMINDER_1_ISSUED
                case.current_stage = "Reminder 1 Issued (Auto)"
                log = AuditLog(action="Auto-escalated to Reminder 1", entity_type="case",
                               entity_id=case.id, case_id=case.id,
                               details=f"Auto after {days_elapsed} days")
                db.add(log)

        # Check appeal window expiry
        from models.appeal import Appeal, AppealDecision
        expired_appeals = db.query(Appeal).filter(
            Appeal.authority_decision == AppealDecision.PENDING,
            Appeal.window_expires_at < now
        ).all()
        for appeal in expired_appeals:
            case = db.query(Case).filter(Case.id == appeal.case_id).first()
            if case:
                case.status = CaseStatus.CLOSED_FINAL
                log = AuditLog(action="Appeal window expired — case closed", entity_type="appeal",
                               entity_id=appeal.id, case_id=case.id)
                db.add(log)
                logger.info(f"Appeal window expired for case {case.file_number}")

        db.commit()
        logger.info(f"[Scheduler] Reminder check completed at {now.isoformat()}")

    except Exception as e:
        logger.error(f"[Scheduler] Error in check_reminder_deadlines: {e}")
        db.rollback()
    finally:
        db.close()


def start_scheduler():
    scheduler.add_job(check_reminder_deadlines, "interval", hours=24, id="reminder_check")
    scheduler.start()
    logger.info("[Scheduler] APScheduler started — daily reminder check active")


def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        logger.info("[Scheduler] APScheduler stopped")

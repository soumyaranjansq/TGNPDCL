from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from models.case import Case, CaseStatus, CaseGravity
from models.employee import Employee
from models.user import User
from auth.jwt_handler import get_current_user
from auth.rbac import require_role

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def _case_stats(query):
    total = query.count()
    minor = query.filter(Case.gravity == CaseGravity.MINOR).count()
    major = query.filter(Case.gravity == CaseGravity.MAJOR).count()
    pending_appeals = query.filter(Case.status == CaseStatus.APPEAL_PENDING).count()
    under_enquiry = query.filter(Case.status == CaseStatus.UNDER_ENQUIRY).count()
    closed = query.filter(Case.status.in_([
        CaseStatus.CLOSED_FINAL, CaseStatus.CLOSED_NOT_PROVED,
        CaseStatus.CLOSED_MAJOR_PENALTY, CaseStatus.CLOSED_APPEAL_COMPLETED
    ])).count()
    return {
        "total": total, "minor": minor, "major": major,
        "pending_appeals": pending_appeals,
        "under_enquiry": under_enquiry, "closed": closed,
        "active": total - closed,
    }


@router.get("/cmd")
def cmd_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("cmd", "gm"))
):
    """CMD / GM full dashboard across all circles."""
    base_query = db.query(Case)
    stats = _case_stats(base_query)

    # Circle-wise breakdown
    circle_data = (
        db.query(Case.circle_id, func.count(Case.id).label("count"))
        .group_by(Case.circle_id).all()
    )
    circles = [{"circle_id": row[0] or "Unknown", "count": row[1]} for row in circle_data]

    # Status breakdown
    status_data = (
        db.query(Case.status, func.count(Case.id).label("count"))
        .group_by(Case.status).all()
    )
    statuses = [{"status": row[0], "count": row[1]} for row in status_data]

    # Recent cases
    recent = db.query(Case).order_by(Case.created_at.desc()).limit(10).all()
    recent_list = [
        {"id": c.id, "file_number": c.file_number, "status": c.status,
         "circle_id": c.circle_id, "gravity": c.gravity,
         "created_at": c.created_at.isoformat() if c.created_at else None}
        for c in recent
    ]

    return {**stats, "circles": circles, "status_breakdown": statuses, "recent_cases": recent_list}


@router.get("/circle/{circle_id}")
def circle_dashboard(
    circle_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("cmd", "gm", "circle_head"))
):
    """Circle-level dashboard."""
    base_query = db.query(Case).filter(Case.circle_id == circle_id)
    stats = _case_stats(base_query)
    cases = base_query.order_by(Case.created_at.desc()).limit(50).all()
    cases_list = [
        {"id": c.id, "file_number": c.file_number, "status": c.status,
         "gravity": c.gravity, "current_stage": c.current_stage,
         "created_at": c.created_at.isoformat() if c.created_at else None}
        for c in cases
    ]
    return {**stats, "circle_id": circle_id, "cases": cases_list}


@router.get("/employee")
def employee_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Employee's own cases dashboard."""
    from models.case import CaseEmployee
    query = db.query(Case).join(CaseEmployee).join(
        Employee, CaseEmployee.employee_id == Employee.id
    ).filter(Employee.id == current_user.employee_id)

    cases = query.order_by(Case.created_at.desc()).all()
    cases_list = [
        {"id": c.id, "file_number": c.file_number, "status": c.status,
         "gravity": c.gravity, "current_stage": c.current_stage,
         "created_at": c.created_at.isoformat() if c.created_at else None}
        for c in cases
    ]
    return {"total": len(cases_list), "cases": cases_list}

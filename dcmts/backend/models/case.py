from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Enum as SAEnum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base
import enum


class CaseStatus(str, enum.Enum):
    REGISTERED = "Registered"
    UNDER_ENQUIRY = "Under Enquiry"
    CLOSED_NOT_PROVED = "Closed - Not Proved"
    AWAITING_DA_DECISION = "Awaiting DA Decision"
    CHARGE_MEMO_ISSUED = "Charge Memo Issued"
    SHOW_CAUSE_ISSUED = "Show Cause Issued"
    AWAITING_RESPONSE = "Awaiting Response"
    REMINDER_1_ISSUED = "Reminder 1 Issued"
    REMINDER_2_ISSUED = "Reminder 2 Issued"
    FINAL_OPPORTUNITY_ISSUED = "Final Opportunity Issued"
    UNDER_CONCURRENCE_REVIEW = "Under Concurrence Committee Review"
    FINAL_ORDER_ISSUED_CONCURRED = "Final Order Issued - Concurred"
    FINAL_ORDER_ISSUED_MODIFIED = "Final Order Issued - Modified"
    FINAL_ORDER_ISSUED_EXPARTE = "Final Order Issued - Ex-parte"
    FINAL_ORDER_SERVED = "Final Order Served"
    APPEAL_PENDING = "Appeal Pending"
    APPEAL_ACCEPTED = "Appeal Accepted - Modified"
    APPEAL_REJECTED = "Appeal Rejected - Confirmed"
    CLOSED_FINAL = "Closed - Final"
    CLOSED_MAJOR_PENALTY = "Closed - Major Penalty"
    CLOSED_APPEAL_COMPLETED = "Closed - Appeal Completed"


class CaseGravity(str, enum.Enum):
    MINOR = "minor"
    MAJOR = "major"


class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    file_number = Column(String(50), unique=True, nullable=False, index=True)
    year = Column(Integer, nullable=False)
    complaint_details = Column(Text, nullable=False)
    status = Column(SAEnum(CaseStatus), default=CaseStatus.REGISTERED, nullable=False)
    gravity = Column(SAEnum(CaseGravity), nullable=True)
    current_stage = Column(String(100), default="Registered")
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)  # Vigilance officer
    enquiry_officer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    controlling_officer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    complaint_doc_path = Column(String(500), nullable=True)
    circle_id = Column(String(100), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())

    # Relationships
    assigned_officer = relationship("User", foreign_keys=[assigned_to])
    enquiry_officer = relationship("User", foreign_keys=[enquiry_officer_id])
    controlling_officer = relationship("User", foreign_keys=[controlling_officer_id])
    creator = relationship("User", foreign_keys=[created_by])
    case_employees = relationship("CaseEmployee", back_populates="case")
    enquiries = relationship("Enquiry", back_populates="case")
    notices = relationship("Notice", back_populates="case")
    responses = relationship("Response", back_populates="case")
    appeals = relationship("Appeal", back_populates="case")
    concurrence_reviews = relationship("ConcurrenceReview", back_populates="case")
    undertakings = relationship("Undertaking", back_populates="case")
    audit_logs = relationship("AuditLog", back_populates="case")


class CaseEmployee(Base):
    __tablename__ = "case_employees"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)

    case = relationship("Case", back_populates="case_employees")
    employee = relationship("Employee")

from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Enum as SAEnum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base
import enum


class NoticeType(str, enum.Enum):
    CHARGE_MEMO = "charge_memo"
    SHOW_CAUSE = "show_cause"
    REMINDER_1 = "reminder1"
    REMINDER_2 = "reminder2"
    FINAL_OPPORTUNITY = "final_opportunity"
    FINAL_ORDER = "final_order"


class Notice(Base):
    __tablename__ = "notices"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    notice_type = Column(SAEnum(NoticeType), nullable=False)
    issue_date = Column(DateTime(timezone=True), server_default=func.now())
    due_date = Column(DateTime(timezone=True), nullable=True)
    acknowledgement_status = Column(Boolean, default=False)
    ack_date = Column(DateTime(timezone=True), nullable=True)
    ack_proof_path = Column(String(500), nullable=True)
    ack_proof_filename = Column(String(255), nullable=True)
    served_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    document_path = Column(String(500), nullable=True)
    document_filename = Column(String(255), nullable=True)
    remarks = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    case = relationship("Case", back_populates="notices")
    served_by_user = relationship("User", foreign_keys=[served_by])

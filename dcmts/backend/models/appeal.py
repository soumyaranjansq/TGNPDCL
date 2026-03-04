from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum as SAEnum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base
import enum


class AppealDecision(str, enum.Enum):
    ACCEPT = "accept"
    REJECT = "reject"
    PENDING = "pending"


class Appeal(Base):
    __tablename__ = "appeals"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    appeal_date = Column(DateTime(timezone=True), server_default=func.now())
    file_path = Column(String(500), nullable=True)
    file_name = Column(String(255), nullable=True)
    authority_decision = Column(SAEnum(AppealDecision), default=AppealDecision.PENDING)
    decision_date = Column(DateTime(timezone=True), nullable=True)
    modified_order_path = Column(String(500), nullable=True)
    modified_order_filename = Column(String(255), nullable=True)
    window_expires_at = Column(DateTime(timezone=True), nullable=True)
    remarks = Column(String(1000), nullable=True)
    filed_by = Column(Integer, ForeignKey("employees.id"), nullable=True)
    decided_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    case = relationship("Case", back_populates="appeals")
    filed_by_employee = relationship("Employee", foreign_keys=[filed_by])
    decided_by_user = relationship("User", foreign_keys=[decided_by])

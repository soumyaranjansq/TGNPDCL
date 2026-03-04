from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Enum as SAEnum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base
import enum


class Verdict(str, enum.Enum):
    PROVED = "proved"
    NOT_PROVED = "not_proved"


class Enquiry(Base):
    __tablename__ = "enquiries"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    officer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    verdict = Column(SAEnum(Verdict), nullable=True)
    report_path = Column(String(500), nullable=True)
    report_filename = Column(String(255), nullable=True)
    findings = Column(Text, nullable=True)
    submission_date = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    case = relationship("Case", back_populates="enquiries")
    officer = relationship("User", foreign_keys=[officer_id])

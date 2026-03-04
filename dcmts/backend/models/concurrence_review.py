from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Enum as SAEnum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base
import enum


class CommitteeDecision(str, enum.Enum):
    CONCUR = "concur"
    MODIFY = "modify"
    PENDING = "pending"


class ConcurrenceReview(Base):
    __tablename__ = "concurrence_reviews"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    committee_decision = Column(SAEnum(CommitteeDecision), default=CommitteeDecision.PENDING)
    recommendation = Column(Text, nullable=True)
    proposed_penalty = Column(String(200), nullable=True)
    reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    case = relationship("Case", back_populates="concurrence_reviews")
    reviewer = relationship("User", foreign_keys=[reviewed_by])

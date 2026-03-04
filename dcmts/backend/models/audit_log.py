from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    role = Column(String(100), nullable=True)
    action = Column(String(200), nullable=False)
    entity_type = Column(String(100), nullable=True)  # case, notice, appeal, etc.
    entity_id = Column(Integer, nullable=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=True)
    details = Column(String(1000), nullable=True)
    ip_address = Column(String(50), nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", foreign_keys=[user_id])
    case = relationship("Case", back_populates="audit_logs")

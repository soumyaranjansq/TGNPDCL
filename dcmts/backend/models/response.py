from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base


class Response(Base):
    __tablename__ = "responses"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    response_type = Column(String(100), nullable=True)  # explanation, rebuttal
    file_path = Column(String(500), nullable=True)
    file_name = Column(String(255), nullable=True)
    submission_date = Column(DateTime(timezone=True), server_default=func.now())

    case = relationship("Case", back_populates="responses")
    employee = relationship("Employee")

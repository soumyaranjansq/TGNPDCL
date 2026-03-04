from sqlalchemy import Column, Integer, String, DateTime, Enum as SAEnum
from sqlalchemy.sql import func
from database import Base
import enum


class ClassOfService(str, enum.Enum):
    CLASS_1 = "1"
    CLASS_2 = "2"
    CLASS_3 = "3"
    CLASS_4 = "4"


class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False)
    designation = Column(String(200), nullable=True)
    circle_id = Column(String(100), nullable=True)
    class_of_service = Column(SAEnum(ClassOfService), nullable=True)
    status = Column(String(50), default="active")  # active, suspended, dismissed, retired
    created_at = Column(DateTime(timezone=True), server_default=func.now())

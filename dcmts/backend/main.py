from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from database import engine
import models  # noqa — imports all models so create_all works

from database import Base, SessionLocal
from auth.jwt_handler import get_password_hash
from models.user import User
from models.employee import Employee

from routers import auth, complaints, enquiry, dc_action, notices, responses, appeals, undertakings, dashboard, files
from services.reminder_scheduler import start_scheduler, stop_scheduler


def seed_users(db):
    """Seed one user per role for testing if they don't already exist."""
    test_users = [
        {"username": "cmd_user", "full_name": "CMD Officer", "role": "cmd", "circle_id": None},
        {"username": "gm_user", "full_name": "GM Officer", "role": "gm", "circle_id": "HQ"},
        {"username": "da_user", "full_name": "Disciplinary Authority", "role": "disciplinary_authority", "circle_id": "HQ"},
        {"username": "eo_user", "full_name": "Enquiry Officer", "role": "enquiry_officer", "circle_id": "HQ"},
        {"username": "co_user", "full_name": "Controlling Officer", "role": "controlling_officer", "circle_id": "CIRCLE-1"},
        {"username": "committee_user", "full_name": "Concurrence Committee Member", "role": "concurrence_committee", "circle_id": None},
        {"username": "circle_head", "full_name": "Circle Head", "role": "circle_head", "circle_id": "CIRCLE-1"},
        {"username": "employee_user", "full_name": "Test Employee", "role": "employee", "circle_id": "CIRCLE-1"},
    ]

    # Seed test employee record
    emp = db.query(Employee).filter(Employee.employee_id == "EMP001").first()
    if not emp:
        emp = Employee(
            employee_id="EMP001",
            name="Test Employee",
            designation="Junior Engineer",
            circle_id="CIRCLE-1",
            status="active",
        )
        db.add(emp)
        db.flush()

    for u in test_users:
        existing = db.query(User).filter(User.username == u["username"]).first()
        if not existing:
            user = User(
                username=u["username"],
                hashed_password=get_password_hash("Admin@1234"),
                role=u["role"],
                full_name=u["full_name"],
                circle_id=u["circle_id"],
                employee_id=emp.id if u["role"] == "employee" else None,
            )
            db.add(user)
    db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_users(db)
    finally:
        db.close()

    os.makedirs(os.getenv("UPLOAD_DIR", "./uploads"), exist_ok=True)
    start_scheduler()
    yield
    # Shutdown
    stop_scheduler()


app = FastAPI(
    title="TGNPDCL — Disciplinary Case Management & Tracking System",
    description="Centralized web application to register, track, and resolve disciplinary cases against employees.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all routers
app.include_router(auth.router)
app.include_router(complaints.router)
app.include_router(enquiry.router)
app.include_router(dc_action.router)
app.include_router(notices.router)
app.include_router(responses.router)
app.include_router(appeals.router)
app.include_router(undertakings.router)
app.include_router(dashboard.router)
app.include_router(files.router)


@app.get("/")
def root():
    return {
        "app": "TGNPDCL DCMTS",
        "version": "1.0.0",
        "docs": "/docs",
        "status": "operational",
    }


@app.get("/health")
def health():
    return {"status": "ok"}

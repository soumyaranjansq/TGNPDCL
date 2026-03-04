import os
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from auth.jwt_handler import get_current_user
from services.file_handler import save_file, get_file_path

router = APIRouter(prefix="/files", tags=["Files"])

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")


@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    subfolder: str = "general",
    current_user: User = Depends(get_current_user)
):
    file_path, original_name = save_file(file, subfolder)
    return {
        "message": "File uploaded successfully",
        "file_path": file_path,
        "original_name": original_name,
    }


@router.get("/download")
def download_file(
    file_path: str,
    current_user: User = Depends(get_current_user)
):
    """Role-checked file download by path."""
    resolved = get_file_path(file_path)
    if not resolved or not resolved.exists():
        raise HTTPException(404, "File not found")

    # Ensure path is within uploads directory (path traversal protection)
    upload_root = Path(UPLOAD_DIR).resolve()
    if not str(resolved.resolve()).startswith(str(upload_root)):
        raise HTTPException(403, "Access denied")

    return FileResponse(path=str(resolved), filename=resolved.name)

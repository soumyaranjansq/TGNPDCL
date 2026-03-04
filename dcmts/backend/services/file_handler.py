import os
import uuid
import shutil
from pathlib import Path
from typing import Optional
from fastapi import UploadFile
from dotenv import load_dotenv

load_dotenv()

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")


def save_file(file: UploadFile, subfolder: str = "general") -> tuple[str, str]:
    """
    Saves an uploaded file to UPLOAD_DIR/subfolder/uuid_filename.
    Returns (relative_file_path, original_filename).
    """
    folder = Path(UPLOAD_DIR) / subfolder
    folder.mkdir(parents=True, exist_ok=True)

    ext = Path(file.filename).suffix
    unique_name = f"{uuid.uuid4().hex}{ext}"
    file_path = folder / unique_name

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return str(file_path), file.filename


def get_file_path(relative_path: str) -> Optional[Path]:
    """Resolves and validates a stored file path."""
    path = Path(relative_path)
    if path.exists():
        return path
    return None

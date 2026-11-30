import hashlib
import os
from typing import Any, Dict

import pymysql
from fastapi import HTTPException

from app.core.logging_config import get_logger
from app.schemas.auth_schema import LoginRequest, RegisterRequest, UpdateProfileRequest

logger = get_logger(__name__)


def get_db_connection():
    """Create a MySQL connection using environment variables or local XAMPP defaults."""
    return pymysql.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "smart_commute"),
        cursorclass=pymysql.cursors.DictCursor,
    )


def hash_password(password: str) -> str:
    """Hash a plaintext password using SHA-256."""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def register_user_account(req: RegisterRequest) -> Dict[str, Any]:
    """Register a new user account if the email is not already taken."""
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute("SELECT id FROM users WHERE email = %s", (req.email,))
            if cursor.fetchone():
                raise HTTPException(status_code=400, detail="Email sudah terdaftar.")
            cursor.execute(
                "INSERT INTO users (full_name, email, password_hash) VALUES (%s, %s, %s)",
                (req.full_name, req.email, hash_password(req.password)),
            )
            conn.commit()
            logger.info("Registered new user account: %s", req.email)
            return {"status": "success", "message": "Pendaftaran berhasil, silakan login."}
    finally:
        conn.close()


def authenticate_user(req: LoginRequest) -> Dict[str, Any]:
    """Verify user credentials and return public user profile payload."""
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute("SELECT id, full_name, email, password_hash FROM users WHERE email = %s", (req.email,))
            user = cursor.fetchone()
            if not user or user["password_hash"] != hash_password(req.password):
                raise HTTPException(status_code=401, detail="Email atau password salah.")
            return {
                "status": "success",
                "user": {"id": user["id"], "full_name": user["full_name"], "email": user["email"]},
            }
    finally:
        conn.close()


def update_user_profile(req: UpdateProfileRequest) -> Dict[str, Any]:
    """Update user display name and optionally password by email."""
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute("SELECT id, email FROM users WHERE email = %s", (req.email,))
            user = cursor.fetchone()
            if not user:
                raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")
            if req.password:
                cursor.execute(
                    "UPDATE users SET full_name = %s, password_hash = %s WHERE email = %s",
                    (req.full_name, hash_password(req.password), req.email),
                )
            else:
                cursor.execute("UPDATE users SET full_name = %s WHERE email = %s", (req.full_name, req.email))
            conn.commit()
            return {
                "status": "success",
                "message": "Profil berhasil diperbarui.",
                "user": {"id": user["id"], "full_name": req.full_name, "email": req.email, "avatar_url": req.avatar_url},
            }
    finally:
        conn.close()

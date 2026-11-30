from fastapi import APIRouter

from app.schemas.auth_schema import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UpdateProfileRequest,
)
from app.services.auth_service import (
    authenticate_user,
    get_db_connection,
    hash_password,
    register_user_account,
    update_user_profile,
)

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/register", response_model=AuthResponse)
def register_user(req: RegisterRequest):
    return register_user_account(req)


@router.post("/login", response_model=AuthResponse)
def login_user(req: LoginRequest):
    return authenticate_user(req)


@router.put("/profile", response_model=AuthResponse)
def update_profile(req: UpdateProfileRequest):
    return update_user_profile(req)


__all__ = [
    "LoginRequest",
    "RegisterRequest",
    "UpdateProfileRequest",
    "get_db_connection",
    "hash_password",
    "router",
]

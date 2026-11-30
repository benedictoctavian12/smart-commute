from typing import Optional
from pydantic import BaseModel


class RegisterRequest(BaseModel):
    full_name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class UpdateProfileRequest(BaseModel):
    email: str
    full_name: str
    avatar_url: Optional[str] = None
    password: Optional[str] = None


class UserProfile(BaseModel):
    id: int
    full_name: str
    email: str
    avatar_url: Optional[str] = None


class AuthResponse(BaseModel):
    status: str
    message: Optional[str] = None
    user: Optional[UserProfile] = None

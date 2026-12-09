from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    username: str
    full_name: str
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    district_name: Optional[str] = None
    created_at: datetime


class UserMe(UserPublic):
    email: EmailStr
    is_active: bool
    is_public_profile: bool
    roles: list[str] = []


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    bio: Optional[str] = Field(default=None, max_length=500)
    district_name: Optional[str] = Field(default=None, max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    is_public_profile: Optional[bool] = None

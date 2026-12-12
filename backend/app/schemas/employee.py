from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class EmployeeCreate(BaseModel):
    first_name: str = Field(min_length=1, max_length=255)
    last_name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role_id: UUID
    job_title: str = Field(min_length=1, max_length=255)
    joined_on: date
    phone: str = Field(min_length=7, max_length=20, pattern=r"^\+?[0-9][0-9\s()-]{6,18}$")
    address: str = Field(min_length=1, max_length=255)
    city: str = Field(min_length=1, max_length=255)
    state: str = Field(min_length=1, max_length=255)
    country: str = Field(min_length=1, max_length=255)
    pincode: str = Field(pattern=r"^\d{6}$")


class EmployeeUpdate(BaseModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=255)
    last_name: str | None = Field(default=None, min_length=1, max_length=255)
    email: EmailStr | None = None
    password: str | None = Field(default=None, min_length=8, max_length=128)
    role_id: UUID | None = None
    job_title: str | None = Field(default=None, min_length=1, max_length=255)
    joined_on: date | None = None
    phone: str | None = Field(default=None, min_length=7, max_length=20, pattern=r"^\+?[0-9][0-9\s()-]{6,18}$")
    address: str | None = Field(default=None, min_length=1, max_length=255)
    city: str | None = Field(default=None, min_length=1, max_length=255)
    state: str | None = Field(default=None, min_length=1, max_length=255)
    country: str | None = Field(default=None, min_length=1, max_length=255)
    pincode: str | None = Field(default=None, pattern=r"^\d{6}$")


class RoleSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str


class EmployeeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    first_name: str
    last_name: str
    email: EmailStr
    job_title: str
    joined_on: date | None
    role: RoleSummary
    can_sign_in: bool
    phone: str
    address: str
    city: str
    state: str
    country: str
    pincode: str
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None

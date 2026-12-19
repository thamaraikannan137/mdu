from datetime import date, datetime
from typing import Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


def _birth_date_not_in_future(value: date | None) -> date | None:
    if value is not None and value > date.today():
        raise ValueError("Date of birth cannot be in the future")
    return value


class EmployeeCreate(BaseModel):
    first_name: str = Field(min_length=1, max_length=255)
    last_name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role_id: UUID
    job_title: str = Field(min_length=1, max_length=255)
    joined_on: date
    date_of_birth: date
    phone: str = Field(min_length=7, max_length=20, pattern=r"^\+?[0-9][0-9\s()-]{6,18}$")
    address: str = Field(min_length=1, max_length=255)
    city: str = Field(min_length=1, max_length=255)
    state: str = Field(min_length=1, max_length=255)
    country: str = Field(min_length=1, max_length=255)
    pincode: str = Field(pattern=r"^\d{6}$")

    @field_validator("date_of_birth")
    @classmethod
    def date_of_birth_not_in_future(cls, value: date) -> date:
        checked = _birth_date_not_in_future(value)
        if checked is None:
            raise ValueError("Date of birth is required")
        return checked

    @model_validator(mode="after")
    def birth_before_joining(self) -> Self:
        if self.date_of_birth >= self.joined_on:
            raise ValueError("Date of birth must be before the date of joining")
        return self


class EmployeeUpdate(BaseModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=255)
    last_name: str | None = Field(default=None, min_length=1, max_length=255)
    email: EmailStr | None = None
    password: str | None = Field(default=None, min_length=8, max_length=128)
    role_id: UUID | None = None
    job_title: str | None = Field(default=None, min_length=1, max_length=255)
    joined_on: date | None = None
    date_of_birth: date | None = None
    phone: str | None = Field(default=None, min_length=7, max_length=20, pattern=r"^\+?[0-9][0-9\s()-]{6,18}$")
    address: str | None = Field(default=None, min_length=1, max_length=255)
    city: str | None = Field(default=None, min_length=1, max_length=255)
    state: str | None = Field(default=None, min_length=1, max_length=255)
    country: str | None = Field(default=None, min_length=1, max_length=255)
    pincode: str | None = Field(default=None, pattern=r"^\d{6}$")

    @field_validator("date_of_birth")
    @classmethod
    def date_of_birth_not_in_future(cls, value: date | None) -> date | None:
        return _birth_date_not_in_future(value)

    @model_validator(mode="after")
    def birth_before_joining(self) -> Self:
        if self.date_of_birth is not None and self.joined_on is not None and self.date_of_birth >= self.joined_on:
            raise ValueError("Date of birth must be before the date of joining")
        return self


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
    date_of_birth: date | None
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

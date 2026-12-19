from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

LeadStatus = Literal["enquiry", "converted"]


def _blank(value: object) -> object:
    if not isinstance(value, str):
        return value
    stripped = value.strip()
    return stripped or None


class LeadCreate(BaseModel):
    company_name: str = Field(min_length=1, max_length=255)
    first_name: str | None = Field(default=None, max_length=255)
    last_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=20, pattern=r"^\+?[0-9][0-9\s()-]{6,18}$")
    address: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=255)
    state: str | None = Field(default=None, max_length=255)
    country: str | None = Field(default=None, max_length=255)
    pincode: str | None = Field(default=None, pattern=r"^\d{6}$")
    enquiry: str = Field(min_length=1, max_length=1000)

    @field_validator("company_name", "enquiry", mode="before")
    @classmethod
    def strip_required(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator(
        "first_name",
        "last_name",
        "email",
        "phone",
        "address",
        "city",
        "state",
        "country",
        "pincode",
        mode="before",
    )
    @classmethod
    def empty_to_none(cls, value: object) -> object:
        return _blank(value)


class LeadUpdate(BaseModel):
    company_name: str | None = Field(default=None, min_length=1, max_length=255)
    first_name: str | None = Field(default=None, max_length=255)
    last_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=20, pattern=r"^\+?[0-9][0-9\s()-]{6,18}$")
    address: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=255)
    state: str | None = Field(default=None, max_length=255)
    country: str | None = Field(default=None, max_length=255)
    pincode: str | None = Field(default=None, pattern=r"^\d{6}$")
    enquiry: str | None = Field(default=None, min_length=1, max_length=1000)

    @field_validator("company_name", "enquiry", mode="before")
    @classmethod
    def strip_required(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator(
        "first_name",
        "last_name",
        "email",
        "phone",
        "address",
        "city",
        "state",
        "country",
        "pincode",
        mode="before",
    )
    @classmethod
    def empty_to_none(cls, value: object) -> object:
        return _blank(value)


class LeadConvert(BaseModel):
    video_limit: int = Field(ge=0, le=999)
    poster_limit: int = Field(ge=0, le=999)
    spend_limit: int = Field(ge=0, le=10_000_000)


class LeadRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_name: str
    first_name: str | None
    last_name: str | None
    email: EmailStr | None
    phone: str | None
    address: str | None
    city: str | None
    state: str | None
    country: str | None
    pincode: str | None
    enquiry: str
    status: LeadStatus
    customer_id: UUID | None
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None

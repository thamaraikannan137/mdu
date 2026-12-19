from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


def _blank(value: object) -> object:
    if not isinstance(value, str):
        return value
    stripped = value.strip()
    return stripped or None


class CustomerCreate(BaseModel):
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
    video_limit: int = Field(ge=0, le=999)
    poster_limit: int = Field(ge=0, le=999)
    spend_limit: int = Field(ge=0, le=10_000_000)
    password: str | None = Field(default=None, min_length=8, max_length=128)

    @field_validator("company_name", mode="before")
    @classmethod
    def strip_company(cls, value: object) -> object:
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
        "password",
        mode="before",
    )
    @classmethod
    def empty_to_none(cls, value: object) -> object:
        return _blank(value)


class CustomerUpdate(BaseModel):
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
    video_limit: int | None = Field(default=None, ge=0, le=999)
    poster_limit: int | None = Field(default=None, ge=0, le=999)
    spend_limit: int | None = Field(default=None, ge=0, le=10_000_000)
    password: str | None = Field(default=None, min_length=8, max_length=128)

    @field_validator("company_name", mode="before")
    @classmethod
    def strip_company(cls, value: object) -> object:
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
        "password",
        mode="before",
    )
    @classmethod
    def empty_to_none(cls, value: object) -> object:
        return _blank(value)


class CustomerRead(BaseModel):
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
    video_limit: int
    poster_limit: int
    spend_limit: int
    login_enabled: bool
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None

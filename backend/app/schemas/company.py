from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

GSTIN_PATTERN = r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$"


def _blank(value: object) -> object:
    if not isinstance(value, str):
        return value
    stripped = value.strip()
    return stripped or None


class CompanyWrite(BaseModel):
    company_name: str = Field(min_length=1, max_length=255)
    gstin: str = Field(min_length=15, max_length=15, pattern=GSTIN_PATTERN)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=20, pattern=r"^\+?[0-9][0-9\s()-]{6,18}$")
    address: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=255)
    state: str | None = Field(default=None, max_length=255)
    country: str | None = Field(default=None, max_length=255)
    pincode: str | None = Field(default=None, pattern=r"^\d{6}$")

    @field_validator("company_name", mode="before")
    @classmethod
    def strip_company(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("gstin", mode="before")
    @classmethod
    def normalise_gstin(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("email", "phone", "address", "city", "state", "country", "pincode", mode="before")
    @classmethod
    def empty_to_none(cls, value: object) -> object:
        return _blank(value)


class CompanyRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_name: str
    gstin: str | None
    email: str | None
    phone: str | None
    address: str | None
    city: str | None
    state: str | None
    country: str | None
    pincode: str | None
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None

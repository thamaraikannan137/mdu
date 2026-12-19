from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

PaymentRequestStatus = Literal["pending", "paid"]


def _blank(value: object) -> object:
    if not isinstance(value, str):
        return value
    stripped = value.strip()
    return stripped or None


class PaymentRequestCreate(BaseModel):
    month: str = Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    amount_paise: int = Field(ge=1, le=1_000_000_000_00)
    due_on: date | None = None
    note: str | None = Field(default=None, max_length=500)

    @field_validator("note", mode="before")
    @classmethod
    def empty_note(cls, value: object) -> object:
        return _blank(value)


class PaymentRequestUpdate(BaseModel):
    status: PaymentRequestStatus | None = None
    due_on: date | None = None
    note: str | None = Field(default=None, max_length=500)
    amount_paise: int | None = Field(default=None, ge=1, le=1_000_000_000_00)

    @field_validator("note", mode="before")
    @classmethod
    def empty_note(cls, value: object) -> object:
        return _blank(value)


class PaymentRequestRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    customer_id: UUID
    month: str
    amount_paise: int
    due_on: date | None
    note: str | None
    status: PaymentRequestStatus
    last_reminded_at: datetime | None
    reminder_count: int
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None


class PaymentRequestList(BaseModel):
    items: list[PaymentRequestRead]


class PaymentReminderRead(PaymentRequestRead):
    company_name: str
    email: str | None
    phone: str | None
    message: str


class PortalPaymentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    month: str
    amount_paise: int
    due_on: date | None
    note: str | None
    status: PaymentRequestStatus
    last_reminded_at: datetime | None
    reminder_count: int


class PortalPaymentList(BaseModel):
    items: list[PortalPaymentRead]

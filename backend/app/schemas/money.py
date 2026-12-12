from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MoneyKind = Literal["purchase", "client", "income"]
PaymentMode = Literal["cash", "upi", "bank", "card", "cheque"]
PAYMENT_MODES = frozenset({"cash", "upi", "bank", "card", "cheque"})

PURCHASE_CATEGORIES = frozenset({"software", "equipment", "office", "salary", "travel", "other"})
CLIENT_CATEGORIES = frozenset({"ads", "production", "travel", "other"})
INCOME_CATEGORIES = frozenset({"payment", "other"})
CATEGORIES = {
    "purchase": PURCHASE_CATEGORIES,
    "client": CLIENT_CATEGORIES,
    "income": INCOME_CATEGORIES,
}


def _blank(value: object) -> object:
    if not isinstance(value, str):
        return value
    stripped = value.strip()
    return stripped or None


class MoneyEntryCreate(BaseModel):
    kind: MoneyKind
    spent_on: date
    amount_paise: int = Field(ge=1, le=1_000_000_000_00)
    customer_id: UUID | None = None
    category: str = Field(min_length=1, max_length=32)
    payment_mode: PaymentMode
    description: str = Field(min_length=1, max_length=500)
    party: str | None = Field(default=None, max_length=255)

    @field_validator("description", mode="before")
    @classmethod
    def strip_description(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("party", mode="before")
    @classmethod
    def empty_party(cls, value: object) -> object:
        return _blank(value)

    @model_validator(mode="after")
    def kind_rules(self) -> "MoneyEntryCreate":
        if self.kind == "purchase":
            self.customer_id = None
        elif self.customer_id is None:
            raise ValueError("Choose a customer")
        if self.category not in CATEGORIES[self.kind]:
            raise ValueError("Choose a category for this kind")
        if self.payment_mode not in PAYMENT_MODES:
            raise ValueError("Choose a mode of payment")
        return self


class MoneyEntryUpdate(BaseModel):
    kind: MoneyKind | None = None
    spent_on: date | None = None
    amount_paise: int | None = Field(default=None, ge=1, le=1_000_000_000_00)
    customer_id: UUID | None = None
    category: str | None = Field(default=None, min_length=1, max_length=32)
    payment_mode: PaymentMode | None = None
    description: str | None = Field(default=None, min_length=1, max_length=500)
    party: str | None = Field(default=None, max_length=255)

    @field_validator("description", mode="before")
    @classmethod
    def strip_description(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("party", mode="before")
    @classmethod
    def empty_party(cls, value: object) -> object:
        return _blank(value)


class MoneyEntryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    kind: MoneyKind
    spent_on: date
    amount_paise: int
    customer_id: UUID | None
    customer_name: str | None
    category: str
    payment_mode: PaymentMode
    description: str
    party: str | None
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None


class MoneyTotals(BaseModel):
    income: int
    expense: int
    balance: int


class MoneyCustomerTotal(BaseModel):
    customer_id: UUID
    company_name: str
    income: int
    expense: int


class MoneyReport(BaseModel):
    month: str
    overall: MoneyTotals
    month_totals: MoneyTotals
    purchases: int
    client_expenses: int
    income: int
    spend_limit: int | None
    by_customer: list[MoneyCustomerTotal]
    items: list[MoneyEntryRead]

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class CustomerMonthlyNoteWrite(BaseModel):
    body: str = Field(max_length=2000)

    @field_validator("body", mode="before")
    @classmethod
    def strip_body(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value


class CustomerMonthlyNoteRead(BaseModel):
    customer_id: UUID
    month: str
    body: str | None
    updated_at: datetime | None

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

PostKind = Literal["video", "poster"]


class CustomerPostCreate(BaseModel):
    kind: PostKind
    description: str = Field(min_length=1, max_length=500)
    posted_on: date
    instagram: bool = False
    facebook: bool = False
    youtube: bool = False
    duration_seconds: int | None = Field(default=None, ge=1, le=86400)

    @field_validator("description", mode="before")
    @classmethod
    def strip_description(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @model_validator(mode="after")
    def platforms_and_duration(self) -> "CustomerPostCreate":
        if not (self.instagram or self.facebook or self.youtube):
            raise ValueError("Choose at least one platform")
        if self.kind == "poster":
            self.duration_seconds = None
        elif self.duration_seconds is None:
            raise ValueError("Enter a duration")
        return self


class CustomerPostRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    customer_id: UUID
    kind: PostKind
    description: str
    posted_on: date
    instagram: bool
    facebook: bool
    youtube: bool
    duration_seconds: int | None
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None


class CustomerPostMonth(BaseModel):
    month: str
    videos: int
    posters: int
    instagram: int
    facebook: int
    youtube: int
    items: list[CustomerPostRead]

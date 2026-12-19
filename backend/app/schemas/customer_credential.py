from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

CredentialPlatform = Literal["instagram", "facebook", "email", "youtube"]
PLATFORMS: tuple[CredentialPlatform, ...] = ("instagram", "facebook", "email", "youtube")


class CustomerCredentialInput(BaseModel):
    platform: CredentialPlatform
    username: str = Field(default="", max_length=255)
    password: str = Field(default="", max_length=255)
    page_url: str = Field(default="", max_length=500)

    @field_validator("username", "page_url")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return value.strip()

    @field_validator("page_url")
    @classmethod
    def page_link(cls, value: str) -> str:
        if value and not value.startswith(("http://", "https://")):
            raise ValueError("Page link must start with http:// or https://")
        return value


class CustomerCredentialsUpdate(BaseModel):
    items: list[CustomerCredentialInput] = Field(min_length=4, max_length=4)

    @field_validator("items")
    @classmethod
    def every_platform(cls, items: list[CustomerCredentialInput]) -> list[CustomerCredentialInput]:
        platforms = [item.platform for item in items]
        if len(set(platforms)) != len(PLATFORMS) or set(platforms) != set(PLATFORMS):
            raise ValueError("Include Instagram, Facebook, email, and YouTube")
        return items


class CustomerCredentialRead(BaseModel):
    platform: CredentialPlatform
    username: str
    password: str
    page_url: str


class CustomerCredentialsRead(BaseModel):
    customer_id: UUID
    items: list[CustomerCredentialRead]

from datetime import date
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from sqlalchemy import Date, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.role import Role


class Employee(Base):
    __tablename__ = "employees"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    first_name: Mapped[str] = mapped_column(String(255))
    last_name: Mapped[str] = mapped_column(String(255))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    job_title: Mapped[str] = mapped_column(String(255))
    joined_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    phone: Mapped[str] = mapped_column(String(20))
    address: Mapped[str] = mapped_column(String(255))
    city: Mapped[str] = mapped_column(String(255))
    state: Mapped[str] = mapped_column(String(255))
    country: Mapped[str] = mapped_column(String(255))
    pincode: Mapped[str] = mapped_column(String(6))
    user_id: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("users.id"), unique=True)
    role_id: Mapped[UUID] = mapped_column(Uuid, ForeignKey("roles.id"))
    role: Mapped["Role"] = relationship()

    @property
    def can_sign_in(self) -> bool:
        return self.user_id is not None

    @property
    def display_name(self) -> str:
        last_name = self.last_name.strip()
        if not last_name:
            return self.first_name
        return f"{self.first_name} {last_name}"

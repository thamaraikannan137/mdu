from uuid import UUID, uuid4

from sqlalchemy import ForeignKey, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class CustomerMonthlyNote(Base):
    __tablename__ = "customer_monthly_notes"
    __table_args__ = (UniqueConstraint("customer_id", "month", name="uq_customer_monthly_notes_customer_month"),)

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    customer_id: Mapped[UUID] = mapped_column(Uuid, ForeignKey("customers.id", ondelete="CASCADE"), index=True)
    month: Mapped[str] = mapped_column(String(7))
    body: Mapped[str] = mapped_column(String(2000))

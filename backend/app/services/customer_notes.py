from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.customer import Customer
from app.models.customer_monthly_note import CustomerMonthlyNote
from app.schemas.customer_note import CustomerMonthlyNoteRead, CustomerMonthlyNoteWrite
from app.services.customers import CustomerNotFound


async def get_note(session: AsyncSession, customer_id: UUID, month: str) -> CustomerMonthlyNoteRead:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    note = await session.scalar(
        select(CustomerMonthlyNote).where(
            CustomerMonthlyNote.customer_id == customer_id,
            CustomerMonthlyNote.month == month,
        )
    )
    if note is None:
        return CustomerMonthlyNoteRead(customer_id=customer_id, month=month, body=None, updated_at=None)
    return CustomerMonthlyNoteRead(
        customer_id=customer_id,
        month=month,
        body=note.body,
        updated_at=note.updated_at,
    )


async def save_note(
    session: AsyncSession,
    customer_id: UUID,
    month: str,
    data: CustomerMonthlyNoteWrite,
    actor_id: UUID,
) -> CustomerMonthlyNoteRead:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    note = await session.scalar(
        select(CustomerMonthlyNote).where(
            CustomerMonthlyNote.customer_id == customer_id,
            CustomerMonthlyNote.month == month,
        )
    )
    now = datetime.now(UTC)
    if data.body == "":
        if note is not None:
            await session.delete(note)
            await session.commit()
        return CustomerMonthlyNoteRead(customer_id=customer_id, month=month, body=None, updated_at=None)
    if note is None:
        note = CustomerMonthlyNote(
            customer_id=customer_id,
            month=month,
            body=data.body,
            created_by=actor_id,
            updated_by=actor_id,
        )
        session.add(note)
    else:
        note.body = data.body
        note.updated_at = now
        note.updated_by = actor_id
    await session.commit()
    await session.refresh(note)
    return CustomerMonthlyNoteRead(
        customer_id=customer_id,
        month=month,
        body=note.body,
        updated_at=note.updated_at,
    )

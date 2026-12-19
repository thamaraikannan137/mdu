from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import case, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.customer import Customer
from app.models.payment_request import PaymentRequest
from app.schemas.payment_request import PaymentRequestCreate, PaymentRequestUpdate
from app.services.customers import CustomerNotFound


class PaymentRequestNotFound(Exception):
    pass


class PaymentRequestNotPending(Exception):
    pass


def reminder_message(customer: Customer, request: PaymentRequest) -> str:
    rupees = request.amount_paise / 100
    amount = f"₹{rupees:,.2f}"
    lines = [
        f"Payment pending for {customer.company_name}",
        f"Month: {request.month}",
        f"Amount: {amount}",
    ]
    if request.due_on is not None:
        lines.append(f"Due on: {request.due_on.isoformat()}")
    if request.note:
        lines.append(request.note)
    lines.append("Please sign in to your mdusofttech account to view this.")
    return "\n".join(lines)


async def list_payment_requests(session: AsyncSession, customer_id: UUID) -> list[PaymentRequest]:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    rows = (
        await session.scalars(
            select(PaymentRequest)
            .where(PaymentRequest.customer_id == customer_id)
            .order_by(
                case((PaymentRequest.status == "pending", 0), else_=1),
                PaymentRequest.created_at.desc(),
            )
        )
    ).all()
    return list(rows)


async def create_payment_request(
    session: AsyncSession,
    customer_id: UUID,
    data: PaymentRequestCreate,
    actor_id: UUID,
) -> PaymentRequest:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    request = PaymentRequest(
        customer_id=customer_id,
        month=data.month,
        amount_paise=data.amount_paise,
        due_on=data.due_on,
        note=data.note,
        status="pending",
        reminder_count=0,
        created_by=actor_id,
        updated_by=actor_id,
    )
    session.add(request)
    await session.commit()
    await session.refresh(request)
    return request


async def get_payment_request(session: AsyncSession, customer_id: UUID, request_id: UUID) -> PaymentRequest:
    request = await session.get(PaymentRequest, request_id)
    if request is None or request.customer_id != customer_id:
        raise PaymentRequestNotFound
    return request


async def update_payment_request(
    session: AsyncSession,
    customer_id: UUID,
    request_id: UUID,
    data: PaymentRequestUpdate,
    actor_id: UUID,
) -> PaymentRequest:
    request = await get_payment_request(session, customer_id, request_id)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(request, key, value)
    request.updated_at = datetime.now(UTC)
    request.updated_by = actor_id
    await session.commit()
    await session.refresh(request)
    return request


async def send_payment_reminder(
    session: AsyncSession,
    customer_id: UUID,
    request_id: UUID,
    actor_id: UUID,
) -> tuple[Customer, PaymentRequest, str]:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    request = await get_payment_request(session, customer_id, request_id)
    if request.status != "pending":
        raise PaymentRequestNotPending
    now = datetime.now(UTC)
    request.last_reminded_at = now
    request.reminder_count = request.reminder_count + 1
    request.updated_at = now
    request.updated_by = actor_id
    await session.commit()
    await session.refresh(request)
    return customer, request, reminder_message(customer, request)


async def delete_payment_request(session: AsyncSession, customer_id: UUID, request_id: UUID) -> None:
    request = await get_payment_request(session, customer_id, request_id)
    await session.delete(request)
    await session.commit()

from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.customer import Customer
from app.schemas.customer import CustomerCreate, CustomerUpdate
from app.services.search import contains_pattern

CustomerSort = Literal["company_name", "first_name", "last_name", "email", "phone", "city"]
SortOrder = Literal["asc", "desc"]


class CustomerEmailAlreadyUsed(Exception):
    pass


class CustomerNotFound(Exception):
    pass


async def create_customer(session: AsyncSession, data: CustomerCreate, actor_id: UUID) -> Customer:
    if data.email is not None:
        existing = await session.scalar(select(Customer).where(Customer.email == data.email))
        if existing is not None:
            raise CustomerEmailAlreadyUsed
    customer = Customer(
        company_name=data.company_name,
        first_name=data.first_name,
        last_name=data.last_name,
        email=data.email,
        phone=data.phone,
        address=data.address,
        city=data.city,
        state=data.state,
        country=data.country,
        pincode=data.pincode,
        video_limit=data.video_limit,
        poster_limit=data.poster_limit,
        spend_limit=data.spend_limit,
        created_by=actor_id,
        updated_by=actor_id,
    )
    session.add(customer)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise CustomerEmailAlreadyUsed
    await session.refresh(customer)
    return customer


async def get_customer(session: AsyncSession, customer_id: UUID) -> Customer:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    return customer


async def update_customer(
    session: AsyncSession,
    customer: Customer,
    data: CustomerUpdate,
    actor_id: UUID,
) -> Customer:
    changes = data.model_dump(exclude_unset=True)
    email = changes.get("email")
    if isinstance(email, str):
        existing = await session.scalar(select(Customer).where(Customer.email == email, Customer.id != customer.id))
        if existing is not None:
            raise CustomerEmailAlreadyUsed
    for key, value in changes.items():
        setattr(customer, key, value)
    customer.updated_at = datetime.now(UTC)
    customer.updated_by = actor_id
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise CustomerEmailAlreadyUsed
    await session.refresh(customer)
    return customer


async def delete_customer(session: AsyncSession, customer: Customer) -> None:
    await session.delete(customer)
    await session.commit()


async def list_customers(
    session: AsyncSession,
    *,
    limit: int,
    offset: int,
    q: str | None,
    sort: CustomerSort,
    order: SortOrder,
) -> tuple[list[Customer], int]:
    statement = select(Customer)
    count = select(func.count()).select_from(Customer)
    term = q.strip() if q else ""
    if term:
        pattern = contains_pattern(term)
        match = or_(
            Customer.company_name.ilike(pattern, escape="\\"),
            Customer.first_name.ilike(pattern, escape="\\"),
            Customer.last_name.ilike(pattern, escape="\\"),
            Customer.email.ilike(pattern, escape="\\"),
            Customer.phone.ilike(pattern, escape="\\"),
            Customer.city.ilike(pattern, escape="\\"),
        )
        statement = statement.where(match)
        count = count.where(match)
    column = {
        "company_name": Customer.company_name,
        "first_name": Customer.first_name,
        "last_name": Customer.last_name,
        "email": Customer.email,
        "phone": Customer.phone,
        "city": Customer.city,
    }[sort]
    direction = column.asc() if order == "asc" else column.desc()
    rows = (await session.scalars(statement.order_by(direction, Customer.id.asc()).limit(limit).offset(offset))).all()
    total = await session.scalar(count)
    return list(rows), int(total or 0)

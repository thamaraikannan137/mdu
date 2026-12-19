from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.customer import Customer
from app.models.lead import Lead
from app.schemas.lead import LeadConvert, LeadCreate, LeadUpdate
from app.services.customers import CustomerEmailAlreadyUsed
from app.services.search import contains_pattern

LeadSort = Literal["company_name", "first_name", "last_name", "email", "phone", "city", "status"]
LeadStatusFilter = Literal["enquiry", "converted", "all"]
SortOrder = Literal["asc", "desc"]


class LeadNotFound(Exception):
    pass


class LeadAlreadyConverted(Exception):
    pass


async def create_lead(session: AsyncSession, data: LeadCreate, actor_id: UUID) -> Lead:
    lead = Lead(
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
        enquiry=data.enquiry,
        status="enquiry",
        created_by=actor_id,
        updated_by=actor_id,
    )
    session.add(lead)
    await session.commit()
    await session.refresh(lead)
    return lead


async def get_lead(session: AsyncSession, lead_id: UUID) -> Lead:
    lead = await session.get(Lead, lead_id)
    if lead is None:
        raise LeadNotFound
    return lead


async def update_lead(session: AsyncSession, lead: Lead, data: LeadUpdate, actor_id: UUID) -> Lead:
    if lead.status == "converted":
        raise LeadAlreadyConverted
    changes = data.model_dump(exclude_unset=True)
    for key, value in changes.items():
        setattr(lead, key, value)
    lead.updated_at = datetime.now(UTC)
    lead.updated_by = actor_id
    await session.commit()
    await session.refresh(lead)
    return lead


async def delete_lead(session: AsyncSession, lead: Lead) -> None:
    await session.delete(lead)
    await session.commit()


async def convert_lead(session: AsyncSession, lead: Lead, data: LeadConvert, actor_id: UUID) -> Lead:
    if lead.status == "converted":
        raise LeadAlreadyConverted
    if lead.email is not None:
        existing = await session.scalar(select(Customer).where(Customer.email == lead.email))
        if existing is not None:
            raise CustomerEmailAlreadyUsed
    customer = Customer(
        company_name=lead.company_name,
        first_name=lead.first_name,
        last_name=lead.last_name,
        email=lead.email,
        phone=lead.phone,
        address=lead.address,
        city=lead.city,
        state=lead.state,
        country=lead.country,
        pincode=lead.pincode,
        video_limit=data.video_limit,
        poster_limit=data.poster_limit,
        spend_limit=data.spend_limit,
        created_by=actor_id,
        updated_by=actor_id,
    )
    session.add(customer)
    try:
        await session.flush()
    except IntegrityError:
        await session.rollback()
        raise CustomerEmailAlreadyUsed
    lead.status = "converted"
    lead.customer_id = customer.id
    lead.updated_at = datetime.now(UTC)
    lead.updated_by = actor_id
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise CustomerEmailAlreadyUsed
    await session.refresh(lead)
    return lead


async def list_leads(
    session: AsyncSession,
    *,
    limit: int,
    offset: int,
    q: str | None,
    sort: LeadSort,
    order: SortOrder,
    status: LeadStatusFilter,
) -> tuple[list[Lead], int]:
    statement = select(Lead)
    count = select(func.count()).select_from(Lead)
    if status != "all":
        statement = statement.where(Lead.status == status)
        count = count.where(Lead.status == status)
    term = q.strip() if q else ""
    if term:
        pattern = contains_pattern(term)
        match = or_(
            Lead.company_name.ilike(pattern, escape="\\"),
            Lead.first_name.ilike(pattern, escape="\\"),
            Lead.last_name.ilike(pattern, escape="\\"),
            Lead.email.ilike(pattern, escape="\\"),
            Lead.phone.ilike(pattern, escape="\\"),
            Lead.city.ilike(pattern, escape="\\"),
            Lead.enquiry.ilike(pattern, escape="\\"),
        )
        statement = statement.where(match)
        count = count.where(match)
    column = {
        "company_name": Lead.company_name,
        "first_name": Lead.first_name,
        "last_name": Lead.last_name,
        "email": Lead.email,
        "phone": Lead.phone,
        "city": Lead.city,
        "status": Lead.status,
    }[sort]
    direction = column.asc() if order == "asc" else column.desc()
    rows = (await session.scalars(statement.order_by(direction, Lead.id.asc()).limit(limit).offset(offset))).all()
    total = await session.scalar(count)
    return list(rows), int(total or 0)

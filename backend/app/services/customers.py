from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.attendance import Attendance, AttendancePunch
from app.models.company import Company
from app.models.customer import Customer
from app.models.customer_credential import CustomerCredential
from app.models.customer_monthly_note import CustomerMonthlyNote
from app.models.customer_post import CustomerPost
from app.models.employee import Employee
from app.models.lead import Lead
from app.models.money_entry import MoneyEntry
from app.models.payment_request import PaymentRequest
from app.models.role import Permission, Role
from app.models.user import User
from app.schemas.customer import CustomerCreate, CustomerUpdate
from app.services.search import contains_pattern
from app.services.users import password_hash

CustomerSort = Literal["company_name", "first_name", "last_name", "email", "phone", "city"]
SortOrder = Literal["asc", "desc"]


class CustomerEmailAlreadyUsed(Exception):
    pass


class CustomerNotFound(Exception):
    pass


class CustomerLoginEmailRequired(Exception):
    pass


class CustomerRoleMissing(Exception):
    pass


async def create_customer(session: AsyncSession, data: CustomerCreate, actor_id: UUID) -> Customer:
    await _ensure_email_available(session, data.email, customer_id=None, user_id=None)
    if data.password is not None and data.email is None:
        raise CustomerLoginEmailRequired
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
    await session.flush()
    if data.password is not None:
        await _sync_login(session, customer, data.password, actor_id, datetime.now(UTC))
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


async def get_customer_for_user(session: AsyncSession, user_id: UUID) -> Customer | None:
    return await session.scalar(select(Customer).where(Customer.user_id == user_id))


async def update_customer(
    session: AsyncSession,
    customer: Customer,
    data: CustomerUpdate,
    actor_id: UUID,
) -> Customer:
    changes = data.model_dump(exclude_unset=True)
    password = changes.pop("password", None)
    email = changes.get("email", customer.email)
    if "email" in changes:
        await _ensure_email_available(session, email if isinstance(email, str) else None, customer.id, customer.user_id)
    for key, value in changes.items():
        setattr(customer, key, value)
    if password is not None and customer.email is None:
        raise CustomerLoginEmailRequired
    if customer.user_id is not None and customer.email is None:
        raise CustomerLoginEmailRequired
    now = datetime.now(UTC)
    customer.updated_at = now
    customer.updated_by = actor_id
    if isinstance(password, str) or customer.user_id is not None:
        await _sync_login(session, customer, password if isinstance(password, str) else None, actor_id, now)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise CustomerEmailAlreadyUsed
    await session.refresh(customer)
    return customer


async def delete_customer(session: AsyncSession, customer: Customer) -> None:
    user_id = customer.user_id
    await session.delete(customer)
    await session.flush()
    if user_id is not None:
        await _clear_user_references(session, user_id)
        user = await session.get(User, user_id)
        if user is not None:
            await session.delete(user)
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


async def _ensure_email_available(
    session: AsyncSession,
    email: str | None,
    customer_id: UUID | None,
    user_id: UUID | None,
) -> None:
    if email is None:
        return
    customer_query = select(Customer).where(Customer.email == email)
    if customer_id is not None:
        customer_query = customer_query.where(Customer.id != customer_id)
    existing = await session.scalar(customer_query)
    user_query = select(User).where(User.email == email)
    if user_id is not None:
        user_query = user_query.where(User.id != user_id)
    taken = await session.scalar(user_query)
    employee = await session.scalar(select(Employee).where(Employee.email == email))
    if existing is not None or taken is not None or employee is not None:
        raise CustomerEmailAlreadyUsed


async def _sync_login(
    session: AsyncSession,
    customer: Customer,
    password: str | None,
    actor_id: UUID,
    now: datetime,
) -> None:
    if customer.email is None:
        raise CustomerLoginEmailRequired
    user = await session.get(User, customer.user_id) if customer.user_id is not None else None
    if user is None:
        if password is None:
            return
        role = await session.scalar(select(Role).where(Role.name == "Customer"))
        if role is None:
            raise CustomerRoleMissing
        user = User(
            email=customer.email,
            password_hash=password_hash.hash(password),
            role_id=role.id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        session.add(user)
        await session.flush()
        customer.user_id = user.id
        return
    user.email = customer.email
    user.updated_at = now
    user.updated_by = actor_id
    if password is not None:
        user.password_hash = password_hash.hash(password)


async def _clear_user_references(session: AsyncSession, user_id: UUID) -> None:
    for model in (
        User,
        Employee,
        Customer,
        CustomerPost,
        CustomerCredential,
        CustomerMonthlyNote,
        Company,
        MoneyEntry,
        PaymentRequest,
        Attendance,
        AttendancePunch,
        Lead,
        Role,
        Permission,
    ):
        await session.execute(
            update(model)
            .where(model.created_by == user_id)
            .values(created_by=None)
            .execution_options(synchronize_session=False)
        )
        await session.execute(
            update(model)
            .where(model.updated_by == user_id)
            .values(updated_by=None)
            .execution_options(synchronize_session=False)
        )
    await session.execute(
        update(Customer).where(Customer.user_id == user_id).values(user_id=None).execution_options(synchronize_session=False)
    )
    await session.flush()

from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.attendance import Attendance, AttendancePunch
from app.models.company import Company
from app.models.customer import Customer
from app.models.customer_credential import CustomerCredential
from app.models.customer_monthly_note import CustomerMonthlyNote
from app.models.customer_post import CustomerPost
from app.models.lead import Lead
from app.models.money_entry import MoneyEntry
from app.models.payment_request import PaymentRequest
from app.models.employee import Employee
from app.models.role import Permission, Role
from app.models.user import User
from app.schemas.employee import EmployeeCreate, EmployeeUpdate
from app.services.search import contains_pattern
from app.services.users import password_hash

EmployeeSort = Literal["first_name", "last_name", "email", "job_title", "joined_on", "phone", "city"]
SortOrder = Literal["asc", "desc"]


class EmployeeEmailAlreadyUsed(Exception):
    pass


class EmployeeNotFound(Exception):
    pass


class RoleNotFound(Exception):
    pass


class InvalidEmployeeDates(Exception):
    pass


class CannotDeleteSelf(Exception):
    pass


class EmployeeDeleteFailed(Exception):
    pass


def _with_role(statement):
    return statement.options(selectinload(Employee.role))


async def create_employee(session: AsyncSession, data: EmployeeCreate, actor_id: UUID) -> Employee:
    existing = await session.scalar(select(Employee).where(Employee.email == data.email))
    existing_user = await session.scalar(select(User).where(User.email == data.email))
    if existing is not None or existing_user is not None:
        raise EmployeeEmailAlreadyUsed
    role = await session.get(Role, data.role_id)
    if role is None:
        raise RoleNotFound

    user = User(
        email=data.email,
        password_hash=password_hash.hash(data.password),
        created_by=actor_id,
        updated_by=actor_id,
    )
    session.add(user)
    await session.flush()
    employee = Employee(
        first_name=data.first_name,
        last_name=data.last_name,
        email=data.email,
        job_title=data.job_title,
        joined_on=data.joined_on,
        date_of_birth=data.date_of_birth,
        phone=data.phone,
        address=data.address,
        city=data.city,
        state=data.state,
        country=data.country,
        pincode=data.pincode,
        user_id=user.id,
        role_id=role.id,
        created_by=actor_id,
        updated_by=actor_id,
    )
    session.add(employee)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise EmployeeEmailAlreadyUsed
    return await get_employee(session, employee.id)


async def get_employee(session: AsyncSession, employee_id: UUID) -> Employee:
    employee = await session.scalar(_with_role(select(Employee).where(Employee.id == employee_id)))
    if employee is None:
        raise EmployeeNotFound
    return employee


async def update_employee(
    session: AsyncSession,
    employee: Employee,
    data: EmployeeUpdate,
    actor_id: UUID,
) -> Employee:
    changes = data.model_dump(exclude_unset=True)
    password = changes.pop("password", None)
    role_id = changes.pop("role_id", None)
    email = changes.get("email")
    if isinstance(email, str):
        existing = await session.scalar(
            select(Employee).where(Employee.email == email, Employee.id != employee.id)
        )
        taken = await session.scalar(select(User).where(User.email == email, User.id != employee.user_id))
        if existing is not None or taken is not None:
            raise EmployeeEmailAlreadyUsed
    if isinstance(role_id, UUID):
        role = await session.get(Role, role_id)
        if role is None:
            raise RoleNotFound
        employee.role_id = role.id
    for key, value in changes.items():
        if value is None:
            continue
        setattr(employee, key, value)
    if (
        employee.date_of_birth is not None
        and employee.joined_on is not None
        and employee.date_of_birth >= employee.joined_on
    ):
        raise InvalidEmployeeDates
    now = datetime.now(UTC)
    employee.updated_at = now
    employee.updated_by = actor_id
    if isinstance(password, str) or employee.user_id is not None:
        await _sync_login(session, employee, password if isinstance(password, str) else None, actor_id, now)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise EmployeeEmailAlreadyUsed
    return await get_employee(session, employee.id)


async def _sync_login(
    session: AsyncSession,
    employee: Employee,
    password: str | None,
    actor_id: UUID,
    now: datetime,
) -> None:
    user = await session.get(User, employee.user_id) if employee.user_id is not None else None
    if user is None:
        if password is None:
            return
        user = User(
            email=employee.email,
            password_hash=password_hash.hash(password),
            created_by=actor_id,
            updated_by=actor_id,
        )
        session.add(user)
        await session.flush()
        employee.user_id = user.id
        return
    user.email = employee.email
    user.updated_at = now
    user.updated_by = actor_id
    if password is not None:
        user.password_hash = password_hash.hash(password)


async def delete_employee(session: AsyncSession, employee: Employee, actor_id: UUID) -> None:
    if employee.user_id is not None and employee.user_id == actor_id:
        raise CannotDeleteSelf
    user_id = employee.user_id
    await session.delete(employee)
    await session.flush()
    if user_id is not None:
        await _clear_user_references(session, user_id)
        user = await session.get(User, user_id)
        if user is not None:
            await session.delete(user)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise EmployeeDeleteFailed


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
        update(Employee)
        .where(Employee.user_id == user_id)
        .values(user_id=None)
        .execution_options(synchronize_session=False)
    )
    await session.flush()


async def list_employees(
    session: AsyncSession,
    *,
    limit: int,
    offset: int,
    q: str | None,
    sort: EmployeeSort,
    order: SortOrder,
) -> tuple[list[Employee], int]:
    statement = _with_role(select(Employee))
    count = select(func.count()).select_from(Employee)
    term = q.strip() if q else ""
    if term:
        pattern = contains_pattern(term)
        match = or_(
            Employee.first_name.ilike(pattern, escape="\\"),
            Employee.last_name.ilike(pattern, escape="\\"),
            Employee.email.ilike(pattern, escape="\\"),
            Employee.job_title.ilike(pattern, escape="\\"),
            Employee.phone.ilike(pattern, escape="\\"),
            Employee.city.ilike(pattern, escape="\\"),
            Employee.pincode.ilike(pattern, escape="\\"),
        )
        statement = statement.where(match)
        count = count.where(match)
    column = {
        "first_name": Employee.first_name,
        "last_name": Employee.last_name,
        "email": Employee.email,
        "job_title": Employee.job_title,
        "joined_on": Employee.joined_on,
        "phone": Employee.phone,
        "city": Employee.city,
    }[sort]
    direction = column.asc() if order == "asc" else column.desc()
    ordering = [direction]
    if sort == "first_name":
        ordering.append(Employee.last_name.asc() if order == "asc" else Employee.last_name.desc())
    ordering.append(Employee.id.asc())
    rows = (await session.scalars(statement.order_by(*ordering).limit(limit).offset(offset))).all()
    total = await session.scalar(count)
    return list(rows), int(total or 0)

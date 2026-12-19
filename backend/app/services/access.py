from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.customer import Customer
from app.models.employee import Employee
from app.models.role import Role
from app.models.user import User


@dataclass
class Access:
    user: User
    employee: Employee | None
    customer: Customer | None
    role: str | None
    permissions: set[str]

    def allows(self, code: str) -> bool:
        return code in self.permissions


async def load_access(session: AsyncSession, user: User) -> Access:
    customer = await session.scalar(select(Customer).where(Customer.user_id == user.id))
    employee = await session.scalar(
        select(Employee)
        .where(Employee.user_id == user.id)
        .options(selectinload(Employee.role).selectinload(Role.permissions))
    )
    if employee is None:
        if user.role_id is None:
            return Access(user=user, employee=None, customer=customer, role=None, permissions=set())
        role = await session.scalar(
            select(Role).where(Role.id == user.role_id).options(selectinload(Role.permissions))
        )
        if role is None:
            return Access(user=user, employee=None, customer=customer, role=None, permissions=set())
        return Access(
            user=user,
            employee=None,
            customer=customer,
            role=role.name,
            permissions={permission.code for permission in role.permissions},
        )
    return Access(
        user=user,
        employee=employee,
        customer=customer,
        role=employee.role.name,
        permissions={permission.code for permission in employee.role.permissions},
    )

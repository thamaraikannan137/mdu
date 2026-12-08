from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.role import Role
from app.schemas.role import RoleRead


async def list_roles(session: AsyncSession) -> list[RoleRead]:
    rows = (
        await session.scalars(select(Role).options(selectinload(Role.permissions)).order_by(Role.name.asc()))
    ).all()
    return [
        RoleRead(
            id=role.id,
            name=role.name,
            description=role.description,
            permissions=sorted(permission.code for permission in role.permissions),
            created_at=role.created_at,
            updated_at=role.updated_at,
            created_by=role.created_by,
            updated_by=role.updated_by,
        )
        for role in rows
    ]

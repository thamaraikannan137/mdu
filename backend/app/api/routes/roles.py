from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.database import get_db
from app.schemas.role import RoleRead
from app.services.roles import list_roles

router = APIRouter(prefix="/roles", tags=["roles"])


@router.get("", response_model=list[RoleRead])
async def get_roles(
    session: AsyncSession = Depends(get_db),
    _: object = Depends(require_permission("employees.read")),
) -> list[RoleRead]:
    return await list_roles(session)

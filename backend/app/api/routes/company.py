from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.database import get_db
from app.models.company import Company
from app.schemas.company import CompanyRead, CompanyWrite
from app.services.access import Access
from app.services.company import get_company, save_company

router = APIRouter(prefix="/company", tags=["company"])


@router.get("", response_model=CompanyRead)
async def read_company(
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("company.read")),
) -> Company:
    return await get_company(session)


@router.put("", response_model=CompanyRead)
async def put_company(
    data: CompanyWrite,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("company.write")),
) -> Company:
    return await save_company(session, data, actor_id=access.user.id)

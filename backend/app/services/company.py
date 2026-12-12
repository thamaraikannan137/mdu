from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.company import Company
from app.schemas.company import CompanyWrite

COMPANY_ID = UUID("33333333-3333-4333-8333-333333333301")


async def get_company(session: AsyncSession) -> Company:
    company = await session.get(Company, COMPANY_ID)
    if company is not None:
        return company
    company = Company(id=COMPANY_ID, company_name="mdusofttech")
    session.add(company)
    await session.commit()
    await session.refresh(company)
    return company


async def save_company(session: AsyncSession, data: CompanyWrite, actor_id: UUID) -> Company:
    company = await session.scalar(select(Company).where(Company.id == COMPANY_ID))
    if company is None:
        company = Company(id=COMPANY_ID, created_by=actor_id)
        session.add(company)
    for key, value in data.model_dump().items():
        setattr(company, key, value)
    company.updated_at = datetime.now(UTC)
    company.updated_by = actor_id
    await session.commit()
    await session.refresh(company)
    return company

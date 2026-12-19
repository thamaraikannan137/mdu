from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.database import get_db
from app.schemas.lead import LeadConvert, LeadCreate, LeadRead, LeadUpdate
from app.schemas.page import Page
from app.services.access import Access
from app.services.customers import CustomerEmailAlreadyUsed
from app.services.leads import (
    LeadAlreadyConverted,
    LeadNotFound,
    LeadSort,
    LeadStatusFilter,
    SortOrder,
    convert_lead,
    create_lead,
    delete_lead,
    get_lead,
    list_leads,
    update_lead,
)

router = APIRouter(prefix="/leads", tags=["leads"])


@router.post("", response_model=LeadRead, status_code=201)
async def post_lead(
    data: LeadCreate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("leads.write")),
) -> LeadRead:
    lead = await create_lead(session, data, actor_id=access.user.id)
    return LeadRead.model_validate(lead)


@router.get("", response_model=Page[LeadRead])
async def get_leads(
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("leads.read")),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    q: str | None = Query(default=None, max_length=200),
    sort: LeadSort = Query(default="company_name"),
    order: SortOrder = Query(default="asc"),
    status: LeadStatusFilter = Query(default="enquiry"),
) -> Page[LeadRead]:
    rows, total = await list_leads(session, limit=limit, offset=offset, q=q, sort=sort, order=order, status=status)
    return Page(items=[LeadRead.model_validate(row) for row in rows], total=total, limit=limit, offset=offset)


@router.get("/{lead_id}", response_model=LeadRead)
async def get_lead_by_id(
    lead_id: UUID,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("leads.read")),
) -> LeadRead:
    try:
        lead = await get_lead(session, lead_id)
    except LeadNotFound:
        raise HTTPException(status_code=404, detail="Lead not found")
    return LeadRead.model_validate(lead)


@router.patch("/{lead_id}", response_model=LeadRead)
async def patch_lead(
    lead_id: UUID,
    data: LeadUpdate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("leads.write")),
) -> LeadRead:
    try:
        lead = await get_lead(session, lead_id)
        updated = await update_lead(session, lead, data, actor_id=access.user.id)
    except LeadNotFound:
        raise HTTPException(status_code=404, detail="Lead not found")
    except LeadAlreadyConverted:
        raise HTTPException(status_code=409, detail="This lead is already a customer")
    return LeadRead.model_validate(updated)


@router.post("/{lead_id}/convert", response_model=LeadRead)
async def post_convert_lead(
    lead_id: UUID,
    data: LeadConvert,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("leads.write")),
) -> LeadRead:
    if not access.allows("customers.write"):
        raise HTTPException(status_code=403, detail="You do not have permission")
    try:
        lead = await get_lead(session, lead_id)
        converted = await convert_lead(session, lead, data, actor_id=access.user.id)
    except LeadNotFound:
        raise HTTPException(status_code=404, detail="Lead not found")
    except LeadAlreadyConverted:
        raise HTTPException(status_code=409, detail="This lead is already a customer")
    except CustomerEmailAlreadyUsed:
        raise HTTPException(status_code=409, detail="Email already used")
    return LeadRead.model_validate(converted)


@router.delete("/{lead_id}", status_code=204)
async def delete_lead_by_id(
    lead_id: UUID,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("leads.write")),
) -> Response:
    try:
        lead = await get_lead(session, lead_id)
        await delete_lead(session, lead)
    except LeadNotFound:
        raise HTTPException(status_code=404, detail="Lead not found")
    return Response(status_code=204)

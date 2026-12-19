from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_portal
from app.core.database import get_db
from app.schemas.customer_note import CustomerMonthlyNoteRead
from app.schemas.customer_post import CustomerPostRead
from app.schemas.payment_request import PortalPaymentList, PortalPaymentRead
from app.schemas.portal import PortalCustomerRead, PortalDashboardRead, PortalProgressRead
from app.services.access import Access
from app.services.customer_notes import get_note
from app.services.customer_posts import list_posts
from app.services.payment_requests import list_payment_requests

router = APIRouter(prefix="/portal", tags=["portal"])


@router.get("", response_model=PortalDashboardRead)
async def get_portal_dashboard(
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_portal),
) -> PortalDashboardRead:
    customer = access.customer
    assert customer is not None
    summary = await list_posts(session, customer.id, month)
    note = await get_note(session, customer.id, month)
    payments = await list_payment_requests(session, customer.id)
    return PortalDashboardRead(
        customer=PortalCustomerRead.model_validate(customer),
        month=month,
        videos=summary.videos,
        posters=summary.posters,
        instagram=summary.instagram,
        facebook=summary.facebook,
        youtube=summary.youtube,
        note=note,
        recent_posts=[CustomerPostRead.model_validate(row) for row in summary.items[:5]],
        pending_payments=[
            PortalPaymentRead.model_validate(row) for row in payments if row.status == "pending"
        ],
    )


@router.get("/progress", response_model=PortalProgressRead)
async def get_portal_progress(
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_portal),
) -> PortalProgressRead:
    customer = access.customer
    assert customer is not None
    summary = await list_posts(session, customer.id, month)
    return PortalProgressRead(
        month=month,
        videos=summary.videos,
        posters=summary.posters,
        instagram=summary.instagram,
        facebook=summary.facebook,
        youtube=summary.youtube,
        video_limit=customer.video_limit,
        poster_limit=customer.poster_limit,
        items=[CustomerPostRead.model_validate(row) for row in summary.items],
    )


@router.get("/notes", response_model=CustomerMonthlyNoteRead)
async def get_portal_notes(
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_portal),
) -> CustomerMonthlyNoteRead:
    customer = access.customer
    assert customer is not None
    return await get_note(session, customer.id, month)


@router.get("/payments", response_model=PortalPaymentList)
async def get_portal_payments(
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_portal),
) -> PortalPaymentList:
    customer = access.customer
    assert customer is not None
    rows = await list_payment_requests(session, customer.id)
    return PortalPaymentList(items=[PortalPaymentRead.model_validate(row) for row in rows])

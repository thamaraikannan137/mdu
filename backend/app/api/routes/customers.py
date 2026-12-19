from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.database import get_db
from app.schemas.customer import CustomerCreate, CustomerRead, CustomerUpdate
from app.schemas.customer_credential import CustomerCredentialsRead, CustomerCredentialsUpdate
from app.schemas.customer_post import CustomerPostCreate, CustomerPostMonth, CustomerPostRead
from app.schemas.page import Page
from app.services.access import Access
from app.services.customer_credentials import list_credentials, save_credentials
from app.services.customer_posts import PostNotFound, create_post, delete_post, list_posts
from app.services.customers import (
    CustomerEmailAlreadyUsed,
    CustomerNotFound,
    CustomerSort,
    SortOrder,
    create_customer,
    delete_customer,
    get_customer,
    list_customers,
    update_customer,
)

router = APIRouter(prefix="/customers", tags=["customers"])


@router.post("", response_model=CustomerRead, status_code=201)
async def post_customer(
    data: CustomerCreate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("customers.write")),
) -> CustomerRead:
    try:
        customer = await create_customer(session, data, actor_id=access.user.id)
    except CustomerEmailAlreadyUsed:
        raise HTTPException(status_code=409, detail="Email already used")
    return CustomerRead.model_validate(customer)


@router.get("", response_model=Page[CustomerRead])
async def get_customers(
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("customers.read")),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    q: str | None = Query(default=None, max_length=200),
    sort: CustomerSort = Query(default="company_name"),
    order: SortOrder = Query(default="asc"),
) -> Page[CustomerRead]:
    rows, total = await list_customers(session, limit=limit, offset=offset, q=q, sort=sort, order=order)
    items = [CustomerRead.model_validate(row) for row in rows]
    return Page(items=items, total=total, limit=limit, offset=offset)


@router.get("/{customer_id}", response_model=CustomerRead)
async def get_customer_by_id(
    customer_id: UUID,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("customers.read")),
) -> CustomerRead:
    try:
        customer = await get_customer(session, customer_id)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    return CustomerRead.model_validate(customer)


@router.patch("/{customer_id}", response_model=CustomerRead)
async def patch_customer(
    customer_id: UUID,
    data: CustomerUpdate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("customers.write")),
) -> CustomerRead:
    try:
        customer = await get_customer(session, customer_id)
        updated = await update_customer(session, customer, data, actor_id=access.user.id)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    except CustomerEmailAlreadyUsed:
        raise HTTPException(status_code=409, detail="Email already used")
    return CustomerRead.model_validate(updated)


@router.delete("/{customer_id}", status_code=204)
async def delete_customer_by_id(
    customer_id: UUID,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("customers.write")),
) -> Response:
    try:
        customer = await get_customer(session, customer_id)
        await delete_customer(session, customer)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    return Response(status_code=204)


@router.get("/{customer_id}/credentials", response_model=CustomerCredentialsRead)
async def get_customer_credentials(
    customer_id: UUID,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("customers.read")),
) -> CustomerCredentialsRead:
    try:
        return await list_credentials(session, customer_id)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")


@router.put("/{customer_id}/credentials", response_model=CustomerCredentialsRead)
async def put_customer_credentials(
    customer_id: UUID,
    data: CustomerCredentialsUpdate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("customers.write")),
) -> CustomerCredentialsRead:
    try:
        return await save_credentials(session, customer_id, data, actor_id=access.user.id)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")


@router.get("/{customer_id}/posts", response_model=CustomerPostMonth)
async def get_customer_posts(
    customer_id: UUID,
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("customers.read")),
) -> CustomerPostMonth:
    try:
        summary = await list_posts(session, customer_id, month)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    return CustomerPostMonth(
        month=month,
        videos=summary.videos,
        posters=summary.posters,
        instagram=summary.instagram,
        facebook=summary.facebook,
        youtube=summary.youtube,
        items=[CustomerPostRead.model_validate(row) for row in summary.items],
    )


@router.post("/{customer_id}/posts", response_model=CustomerPostRead, status_code=201)
async def post_customer_post(
    customer_id: UUID,
    data: CustomerPostCreate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("customers.write")),
) -> CustomerPostRead:
    try:
        post = await create_post(session, customer_id, data, actor_id=access.user.id)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    return CustomerPostRead.model_validate(post)


@router.delete("/{customer_id}/posts/{post_id}", status_code=204)
async def delete_customer_post(
    customer_id: UUID,
    post_id: UUID,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("customers.write")),
) -> Response:
    try:
        await delete_post(session, customer_id, post_id)
    except PostNotFound:
        raise HTTPException(status_code=404, detail="Post not found")
    return Response(status_code=204)

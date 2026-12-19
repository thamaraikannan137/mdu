from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.database import get_db
from app.schemas.customer import CustomerCreate, CustomerRead, CustomerUpdate
from app.schemas.customer_credential import CustomerCredentialsRead, CustomerCredentialsUpdate
from app.schemas.customer_note import CustomerMonthlyNoteRead, CustomerMonthlyNoteWrite
from app.schemas.customer_post import CustomerPostCreate, CustomerPostMonth, CustomerPostRead
from app.schemas.page import Page
from app.schemas.payment_request import (
    PaymentReminderRead,
    PaymentRequestCreate,
    PaymentRequestList,
    PaymentRequestRead,
    PaymentRequestUpdate,
)
from app.services.access import Access
from app.services.customer_credentials import list_credentials, save_credentials
from app.services.customer_notes import get_note, save_note
from app.services.customer_posts import PostNotFound, create_post, delete_post, list_posts
from app.services.payment_requests import (
    PaymentRequestNotFound,
    PaymentRequestNotPending,
    create_payment_request,
    delete_payment_request,
    list_payment_requests,
    send_payment_reminder,
    update_payment_request,
)
from app.services.customers import (
    CustomerEmailAlreadyUsed,
    CustomerLoginEmailRequired,
    CustomerNotFound,
    CustomerRoleMissing,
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
    except CustomerLoginEmailRequired:
        raise HTTPException(status_code=422, detail="Enter an email to enable login")
    except CustomerRoleMissing:
        raise HTTPException(status_code=500, detail="Customer login is not set up")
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
    except CustomerLoginEmailRequired:
        raise HTTPException(status_code=422, detail="Enter an email to enable login")
    except CustomerRoleMissing:
        raise HTTPException(status_code=500, detail="Customer login is not set up")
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


@router.get("/{customer_id}/notes", response_model=CustomerMonthlyNoteRead)
async def get_customer_notes(
    customer_id: UUID,
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("customers.read")),
) -> CustomerMonthlyNoteRead:
    try:
        return await get_note(session, customer_id, month)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")


@router.put("/{customer_id}/notes", response_model=CustomerMonthlyNoteRead)
async def put_customer_notes(
    customer_id: UUID,
    data: CustomerMonthlyNoteWrite,
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("customers.write")),
) -> CustomerMonthlyNoteRead:
    try:
        return await save_note(session, customer_id, month, data, actor_id=access.user.id)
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


@router.get("/{customer_id}/payment-requests", response_model=PaymentRequestList)
async def get_customer_payment_requests(
    customer_id: UUID,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("money.read")),
) -> PaymentRequestList:
    try:
        rows = await list_payment_requests(session, customer_id)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    return PaymentRequestList(items=[PaymentRequestRead.model_validate(row) for row in rows])


@router.post("/{customer_id}/payment-requests", response_model=PaymentRequestRead, status_code=201)
async def post_customer_payment_request(
    customer_id: UUID,
    data: PaymentRequestCreate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("money.write")),
) -> PaymentRequestRead:
    try:
        request = await create_payment_request(session, customer_id, data, actor_id=access.user.id)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    return PaymentRequestRead.model_validate(request)


@router.patch("/{customer_id}/payment-requests/{request_id}", response_model=PaymentRequestRead)
async def patch_customer_payment_request(
    customer_id: UUID,
    request_id: UUID,
    data: PaymentRequestUpdate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("money.write")),
) -> PaymentRequestRead:
    try:
        request = await update_payment_request(session, customer_id, request_id, data, actor_id=access.user.id)
    except PaymentRequestNotFound:
        raise HTTPException(status_code=404, detail="Payment request not found")
    return PaymentRequestRead.model_validate(request)


@router.post("/{customer_id}/payment-requests/{request_id}/remind", response_model=PaymentReminderRead)
async def post_customer_payment_reminder(
    customer_id: UUID,
    request_id: UUID,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("money.write")),
) -> PaymentReminderRead:
    try:
        customer, request, message = await send_payment_reminder(
            session, customer_id, request_id, actor_id=access.user.id
        )
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    except PaymentRequestNotFound:
        raise HTTPException(status_code=404, detail="Payment request not found")
    except PaymentRequestNotPending:
        raise HTTPException(status_code=422, detail="This payment is already paid")
    payload = PaymentRequestRead.model_validate(request).model_dump()
    return PaymentReminderRead(
        **payload,
        company_name=customer.company_name,
        email=customer.email,
        phone=customer.phone,
        message=message,
    )


@router.delete("/{customer_id}/payment-requests/{request_id}", status_code=204)
async def delete_customer_payment_request(
    customer_id: UUID,
    request_id: UUID,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("money.write")),
) -> Response:
    try:
        await delete_payment_request(session, customer_id, request_id)
    except PaymentRequestNotFound:
        raise HTTPException(status_code=404, detail="Payment request not found")
    return Response(status_code=204)

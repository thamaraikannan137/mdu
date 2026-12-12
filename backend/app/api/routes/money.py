from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.database import get_db
from app.schemas.money import MoneyCustomerTotal, MoneyEntryCreate, MoneyEntryRead, MoneyEntryUpdate, MoneyReport, MoneyTotals
from app.services.access import Access
from app.services.customers import CustomerNotFound
from app.services.money import (
    MoneyEntryInvalid,
    MoneyEntryNotFound,
    MoneyItem,
    create_money,
    delete_money,
    money_report,
    update_money,
)

router = APIRouter(prefix="/money", tags=["money"])


def _read(item: MoneyItem) -> MoneyEntryRead:
    entry = item.entry
    return MoneyEntryRead(
        id=entry.id,
        kind=entry.kind,
        spent_on=entry.spent_on,
        amount_paise=entry.amount_paise,
        customer_id=entry.customer_id,
        customer_name=item.customer_name,
        category=entry.category,
        payment_mode=entry.payment_mode,
        description=entry.description,
        party=entry.party,
        created_at=entry.created_at,
        updated_at=entry.updated_at,
        created_by=entry.created_by,
        updated_by=entry.updated_by,
    )


@router.get("", response_model=MoneyReport)
async def get_money(
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    customer_id: UUID | None = None,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("money.read")),
) -> MoneyReport:
    try:
        report = await money_report(session, month, customer_id)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    return MoneyReport(
        month=month,
        overall=MoneyTotals(
            income=report.overall_income,
            expense=report.overall_expense,
            balance=report.overall_income - report.overall_expense,
        ),
        month_totals=MoneyTotals(
            income=report.month_income,
            expense=report.month_expense,
            balance=report.month_income - report.month_expense,
        ),
        purchases=report.purchases,
        client_expenses=report.client_expenses,
        income=report.income,
        spend_limit=report.spend_limit,
        by_customer=[
            MoneyCustomerTotal(
                customer_id=row.customer_id,
                company_name=row.company_name,
                income=row.income,
                expense=row.expense,
            )
            for row in report.by_customer
        ],
        items=[_read(item) for item in report.items],
    )


@router.post("", response_model=MoneyEntryRead, status_code=201)
async def post_money(
    data: MoneyEntryCreate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("money.write")),
) -> MoneyEntryRead:
    try:
        item = await create_money(session, data, actor_id=access.user.id)
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    except MoneyEntryInvalid as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    return _read(item)


@router.patch("/{entry_id}", response_model=MoneyEntryRead)
async def patch_money(
    entry_id: UUID,
    data: MoneyEntryUpdate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("money.write")),
) -> MoneyEntryRead:
    try:
        item = await update_money(session, entry_id, data, actor_id=access.user.id)
    except MoneyEntryNotFound:
        raise HTTPException(status_code=404, detail="Entry not found")
    except CustomerNotFound:
        raise HTTPException(status_code=404, detail="Customer not found")
    except MoneyEntryInvalid as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    return _read(item)


@router.delete("/{entry_id}", status_code=204)
async def delete_money_entry(
    entry_id: UUID,
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("money.write")),
) -> Response:
    try:
        await delete_money(session, entry_id)
    except MoneyEntryNotFound:
        raise HTTPException(status_code=404, detail="Entry not found")
    return Response(status_code=204)

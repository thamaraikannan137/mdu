from dataclasses import dataclass
from datetime import UTC, date, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.customer import Customer
from app.models.money_entry import MoneyEntry
from app.schemas.money import CATEGORIES, PAYMENT_MODES, MoneyEntryCreate, MoneyEntryUpdate
from app.services.customers import CustomerNotFound


class MoneyEntryNotFound(Exception):
    pass


class MoneyEntryInvalid(Exception):
    pass


@dataclass
class MoneyItem:
    entry: MoneyEntry
    customer_name: str | None


@dataclass
class CustomerMoney:
    customer_id: UUID
    company_name: str
    income: int
    expense: int


@dataclass
class MoneyReportData:
    overall_income: int
    overall_expense: int
    month_income: int
    month_expense: int
    purchases: int
    client_expenses: int
    income: int
    spend_limit: int | None
    by_customer: list[CustomerMoney]
    items: list[MoneyItem]


def month_bounds(month: str) -> tuple[date, date]:
    year_text, month_text = month.split("-")
    year = int(year_text)
    month_number = int(month_text)
    start = date(year, month_number, 1)
    if month_number == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, month_number + 1, 1)
    return start, end


def check_entry(kind: str, customer_id: UUID | None, category: str, payment_mode: str) -> None:
    if kind == "purchase":
        if customer_id is not None:
            raise MoneyEntryInvalid("A purchase has no customer")
    elif customer_id is None:
        raise MoneyEntryInvalid("Choose a customer")
    if category not in CATEGORIES[kind]:
        raise MoneyEntryInvalid("Choose a category for this kind")
    if payment_mode not in PAYMENT_MODES:
        raise MoneyEntryInvalid("Choose a mode of payment")


def _split(rows: list[MoneyEntry]) -> tuple[int, int]:
    income = sum(row.amount_paise for row in rows if row.kind == "income")
    expense = sum(row.amount_paise for row in rows if row.kind != "income")
    return income, expense


async def _customer_name(session: AsyncSession, customer_id: UUID | None) -> str | None:
    if customer_id is None:
        return None
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    return customer.company_name


async def money_report(
    session: AsyncSession,
    month: str,
    customer_id: UUID | None,
) -> MoneyReportData:
    spend_limit: int | None = None
    if customer_id is not None:
        customer = await session.get(Customer, customer_id)
        if customer is None:
            raise CustomerNotFound
        spend_limit = customer.spend_limit
    statement = (
        select(MoneyEntry, Customer.company_name)
        .outerjoin(Customer, Customer.id == MoneyEntry.customer_id)
        .order_by(MoneyEntry.spent_on.desc(), MoneyEntry.created_at.desc())
    )
    if customer_id is not None:
        statement = statement.where(MoneyEntry.customer_id == customer_id, MoneyEntry.kind != "purchase")
    loaded = list((await session.execute(statement)).all())
    items = [MoneyItem(entry=row, customer_name=name) for row, name in loaded]
    entries = [item.entry for item in items]
    start, end = month_bounds(month)
    month_items = [item for item in items if start <= item.entry.spent_on < end]
    month_entries = [item.entry for item in month_items]
    overall_income, overall_expense = _split(entries)
    month_income, month_expense = _split(month_entries)
    groups: dict[UUID, CustomerMoney] = {}
    for item in month_items:
        if item.entry.customer_id is None or item.customer_name is None:
            continue
        bucket = groups.get(item.entry.customer_id)
        if bucket is None:
            bucket = CustomerMoney(item.entry.customer_id, item.customer_name, 0, 0)
            groups[item.entry.customer_id] = bucket
        if item.entry.kind == "income":
            bucket.income += item.entry.amount_paise
        elif item.entry.kind == "client":
            bucket.expense += item.entry.amount_paise
    return MoneyReportData(
        overall_income=overall_income,
        overall_expense=overall_expense,
        month_income=month_income,
        month_expense=month_expense,
        purchases=sum(row.amount_paise for row in month_entries if row.kind == "purchase"),
        client_expenses=sum(row.amount_paise for row in month_entries if row.kind == "client"),
        income=sum(row.amount_paise for row in month_entries if row.kind == "income"),
        spend_limit=spend_limit,
        by_customer=sorted(groups.values(), key=lambda row: row.company_name.lower()),
        items=month_items,
    )


async def create_money(session: AsyncSession, data: MoneyEntryCreate, actor_id: UUID) -> MoneyItem:
    check_entry(data.kind, data.customer_id, data.category, data.payment_mode)
    name = await _customer_name(session, data.customer_id)
    entry = MoneyEntry(
        kind=data.kind,
        spent_on=data.spent_on,
        amount_paise=data.amount_paise,
        customer_id=data.customer_id,
        category=data.category,
        payment_mode=data.payment_mode,
        description=data.description,
        party=data.party,
        created_by=actor_id,
        updated_by=actor_id,
    )
    session.add(entry)
    await session.commit()
    await session.refresh(entry)
    return MoneyItem(entry=entry, customer_name=name)


async def update_money(
    session: AsyncSession,
    entry_id: UUID,
    data: MoneyEntryUpdate,
    actor_id: UUID,
) -> MoneyItem:
    entry = await session.get(MoneyEntry, entry_id)
    if entry is None:
        raise MoneyEntryNotFound
    changes = data.model_dump(exclude_unset=True)
    for key, value in changes.items():
        setattr(entry, key, value)
    if entry.kind == "purchase":
        entry.customer_id = None
    check_entry(entry.kind, entry.customer_id, entry.category, entry.payment_mode)
    name = await _customer_name(session, entry.customer_id)
    entry.updated_at = datetime.now(UTC)
    entry.updated_by = actor_id
    await session.commit()
    await session.refresh(entry)
    return MoneyItem(entry=entry, customer_name=name)


async def delete_money(session: AsyncSession, entry_id: UUID) -> None:
    entry = await session.get(MoneyEntry, entry_id)
    if entry is None:
        raise MoneyEntryNotFound
    await session.delete(entry)
    await session.commit()

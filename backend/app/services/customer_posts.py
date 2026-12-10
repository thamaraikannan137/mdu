from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.customer import Customer
from app.models.customer_post import CustomerPost
from app.schemas.customer_post import CustomerPostCreate
from app.services.customers import CustomerNotFound


class PostNotFound(Exception):
    pass


@dataclass
class PostMonth:
    videos: int
    posters: int
    instagram: int
    facebook: int
    youtube: int
    items: list[CustomerPost]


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


async def list_posts(session: AsyncSession, customer_id: UUID, month: str) -> PostMonth:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    start, end = month_bounds(month)
    rows = list(
        (
            await session.scalars(
                select(CustomerPost)
                .where(
                    CustomerPost.customer_id == customer_id,
                    CustomerPost.posted_on >= start,
                    CustomerPost.posted_on < end,
                )
                .order_by(CustomerPost.posted_on.desc(), CustomerPost.created_at.desc())
            )
        ).all()
    )
    videos = [row for row in rows if row.kind == "video"]
    return PostMonth(
        videos=len(videos),
        posters=sum(1 for row in rows if row.kind == "poster"),
        instagram=sum(1 for row in videos if row.instagram),
        facebook=sum(1 for row in videos if row.facebook),
        youtube=sum(1 for row in videos if row.youtube),
        items=rows,
    )


async def create_post(
    session: AsyncSession,
    customer_id: UUID,
    data: CustomerPostCreate,
    actor_id: UUID,
) -> CustomerPost:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    post = CustomerPost(
        customer_id=customer_id,
        kind=data.kind,
        description=data.description,
        posted_on=data.posted_on,
        instagram=data.instagram,
        facebook=data.facebook,
        youtube=data.youtube,
        duration_seconds=data.duration_seconds,
        created_by=actor_id,
        updated_by=actor_id,
    )
    session.add(post)
    await session.commit()
    await session.refresh(post)
    return post


async def delete_post(session: AsyncSession, customer_id: UUID, post_id: UUID) -> None:
    post = await session.get(CustomerPost, post_id)
    if post is None or post.customer_id != customer_id:
        raise PostNotFound
    await session.delete(post)
    await session.commit()

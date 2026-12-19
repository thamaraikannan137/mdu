from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.credential_crypto import decrypt_secret, encrypt_secret
from app.models.customer import Customer
from app.models.customer_credential import CustomerCredential
from app.schemas.customer_credential import (
    PLATFORMS,
    CustomerCredentialRead,
    CustomerCredentialsRead,
    CustomerCredentialsUpdate,
)
from app.services.customers import CustomerNotFound


async def list_credentials(session: AsyncSession, customer_id: UUID) -> CustomerCredentialsRead:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    rows = (
        await session.scalars(select(CustomerCredential).where(CustomerCredential.customer_id == customer_id))
    ).all()
    stored = {row.platform: row for row in rows}
    items = [
        CustomerCredentialRead(
            platform=platform,
            username=stored[platform].username if platform in stored else "",
            password=decrypt_secret(stored[platform].password_encrypted) if platform in stored else "",
            page_url=stored[platform].page_url if platform in stored else "",
        )
        for platform in PLATFORMS
    ]
    return CustomerCredentialsRead(customer_id=customer_id, items=items)


async def save_credentials(
    session: AsyncSession,
    customer_id: UUID,
    data: CustomerCredentialsUpdate,
    actor_id: UUID,
) -> CustomerCredentialsRead:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise CustomerNotFound
    rows = (
        await session.scalars(select(CustomerCredential).where(CustomerCredential.customer_id == customer_id))
    ).all()
    stored = {row.platform: row for row in rows}
    now = datetime.now(UTC)
    for item in data.items:
        row = stored.get(item.platform)
        if row is None:
            row = CustomerCredential(
                customer_id=customer_id,
                platform=item.platform,
                created_by=actor_id,
            )
            session.add(row)
        row.username = item.username
        row.password_encrypted = encrypt_secret(item.password)
        row.page_url = item.page_url
        row.updated_at = now
        row.updated_by = actor_id
    await session.commit()
    return await list_credentials(session, customer_id)

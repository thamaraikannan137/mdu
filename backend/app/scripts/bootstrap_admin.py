import asyncio
from uuid import UUID

from sqlalchemy import select

from app.core.config import settings
from app.core.database import SessionLocal, engine
from app.models.role import Role
from app.models.user import User
from app.schemas.user import UserCreate
from app.services.users import password_hash

ADMIN_ROLE_ID = UUID("22222222-2222-4222-8222-222222222201")


async def bootstrap_admin() -> None:
    if settings.bootstrap_admin_email is None or settings.bootstrap_admin_password is None:
        raise RuntimeError("Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD")

    credentials = UserCreate(
        email=settings.bootstrap_admin_email,
        password=settings.bootstrap_admin_password,
    )
    async with SessionLocal() as session:
        existing = await session.scalar(select(User).where(User.email == credentials.email))
        if existing is not None:
            if existing.role_id == ADMIN_ROLE_ID:
                print(f"Admin already exists: {existing.email}")
                return
            raise RuntimeError(f"User already exists and was not changed: {existing.email}")

        role = await session.get(Role, ADMIN_ROLE_ID)
        if role is None:
            raise RuntimeError("Admin role is missing; run the Azure SQL migration first")

        user = User(
            email=str(credentials.email),
            password_hash=password_hash.hash(credentials.password),
            role_id=role.id,
        )
        session.add(user)
        await session.commit()
        print(f"Created admin: {user.email}")


async def main() -> None:
    try:
        await bootstrap_admin()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

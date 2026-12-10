from collections.abc import AsyncIterator

from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

# A paused Azure SQL database can take longer than the driver default to accept the first login.
database_url = make_url(settings.database_url).update_query_dict(
    {"LoginTimeout": "60", "ConnectRetryCount": "3", "ConnectRetryInterval": "10"},
    append=True,
)
engine = create_async_engine(database_url)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def get_db() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise

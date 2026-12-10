from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


async def database_connected(session: AsyncSession) -> bool:
    try:
        await session.execute(text("SELECT 1"))
    except Exception:
        try:
            await session.rollback()
        except Exception:
            pass
        return False
    return True

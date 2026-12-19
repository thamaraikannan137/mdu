from uuid import UUID

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import InvalidToken, read_user_id
from app.models.user import User
from app.services.access import Access, load_access

bearer = HTTPBearer(auto_error=False)


async def _user_from_token(
    credentials: HTTPAuthorizationCredentials | None,
    session: AsyncSession,
) -> User:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        user_id = read_user_id(credentials.credentials)
    except InvalidToken:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await session.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    session: AsyncSession = Depends(get_db),
) -> User:
    return await _user_from_token(credentials, session)


async def get_access(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    session: AsyncSession = Depends(get_db),
) -> Access:
    user = await _user_from_token(credentials, session)
    return await load_access(session, user)


def require_permission(code: str):
    async def dependency(access: Access = Depends(get_access)) -> Access:
        if not access.allows(code):
            raise HTTPException(status_code=403, detail="You do not have permission")
        return access

    return dependency


def visible_employee_id(access: Access, broad: str) -> UUID | None:
    if access.allows(broad):
        return None
    if access.employee is not None and access.allows("self.read"):
        return access.employee.id
    raise HTTPException(status_code=403, detail="You can only view your own data")


async def require_portal(access: Access = Depends(get_access)) -> Access:
    if access.customer is None or not access.allows("portal.read"):
        raise HTTPException(status_code=403, detail="You can only view your own data")
    return access

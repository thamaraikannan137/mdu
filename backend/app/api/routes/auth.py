from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_access
from app.core.database import get_db
from app.core.security import create_access_token
from app.schemas.user import SessionRead, Token, UserCreate, UserRead
from app.services.access import Access, load_access
from app.services.users import EmailAlreadyUsed, InvalidCredentials, authenticate, register

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserRead, status_code=201)
async def register_user(data: UserCreate, session: AsyncSession = Depends(get_db)) -> UserRead:
    try:
        user = await register(session, data)
    except EmailAlreadyUsed:
        raise HTTPException(status_code=409, detail="Email already used")
    return UserRead.model_validate(user)


def _session(access: Access) -> SessionRead:
    employee = access.employee
    customer = access.customer
    return SessionRead(
        user=UserRead.model_validate(access.user),
        employee_id=employee.id if employee is not None else None,
        employee_name=employee.display_name if employee is not None else None,
        customer_id=customer.id if customer is not None else None,
        customer_name=customer.company_name if customer is not None else None,
        role=access.role,
        permissions=sorted(access.permissions),
    )


@router.post("/login", response_model=Token)
async def login(data: UserCreate, session: AsyncSession = Depends(get_db)) -> Token:
    try:
        user = await authenticate(session, data)
    except InvalidCredentials:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    access = await load_access(session, user)
    current = _session(access)
    return Token(access_token=create_access_token(user.id), **current.model_dump())


@router.get("/me", response_model=SessionRead)
async def me(access: Access = Depends(get_access)) -> SessionRead:
    return _session(access)

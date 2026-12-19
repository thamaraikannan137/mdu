from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_access, require_permission
from app.core.database import get_db
from app.schemas.employee import EmployeeCreate, EmployeeRead, EmployeeUpdate
from app.schemas.page import Page
from app.services.access import Access
from app.services.employees import (
    CannotDeleteSelf,
    EmployeeDeleteFailed,
    EmployeeEmailAlreadyUsed,
    EmployeeNotFound,
    EmployeeSort,
    InvalidEmployeeDates,
    RoleNotFound,
    SortOrder,
    create_employee,
    delete_employee,
    get_employee,
    list_employees,
    update_employee,
)

router = APIRouter(prefix="/employees", tags=["employees"])


@router.post("", response_model=EmployeeRead, status_code=201)
async def post_employee(
    data: EmployeeCreate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("employees.write")),
) -> EmployeeRead:
    try:
        employee = await create_employee(session, data, actor_id=access.user.id)
    except EmployeeEmailAlreadyUsed:
        raise HTTPException(status_code=409, detail="Email already used")
    except RoleNotFound:
        raise HTTPException(status_code=422, detail="Choose a role")
    return EmployeeRead.model_validate(employee)


@router.get("", response_model=Page[EmployeeRead])
async def get_employees(
    session: AsyncSession = Depends(get_db),
    _: Access = Depends(require_permission("employees.read")),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    q: str | None = Query(default=None, max_length=200),
    sort: EmployeeSort = Query(default="first_name"),
    order: SortOrder = Query(default="asc"),
) -> Page[EmployeeRead]:
    rows, total = await list_employees(session, limit=limit, offset=offset, q=q, sort=sort, order=order)
    items = [EmployeeRead.model_validate(row) for row in rows]
    return Page(items=items, total=total, limit=limit, offset=offset)


@router.get("/{employee_id}", response_model=EmployeeRead)
async def get_employee_by_id(
    employee_id: UUID,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(get_access),
) -> EmployeeRead:
    if not access.allows("employees.read") and (access.employee is None or access.employee.id != employee_id):
        raise HTTPException(status_code=403, detail="You can only view your own data")
    try:
        employee = await get_employee(session, employee_id)
    except EmployeeNotFound:
        raise HTTPException(status_code=404, detail="Employee not found")
    return EmployeeRead.model_validate(employee)


@router.patch("/{employee_id}", response_model=EmployeeRead)
async def patch_employee(
    employee_id: UUID,
    data: EmployeeUpdate,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("employees.write")),
) -> EmployeeRead:
    try:
        employee = await get_employee(session, employee_id)
        updated = await update_employee(session, employee, data, actor_id=access.user.id)
    except EmployeeNotFound:
        raise HTTPException(status_code=404, detail="Employee not found")
    except EmployeeEmailAlreadyUsed:
        raise HTTPException(status_code=409, detail="Email already used")
    except RoleNotFound:
        raise HTTPException(status_code=422, detail="Choose a role")
    except InvalidEmployeeDates:
        raise HTTPException(status_code=422, detail="Date of birth must be before the date of joining")
    return EmployeeRead.model_validate(updated)


@router.delete("/{employee_id}", status_code=204)
async def delete_employee_by_id(
    employee_id: UUID,
    session: AsyncSession = Depends(get_db),
    access: Access = Depends(require_permission("employees.write")),
) -> Response:
    try:
        employee = await get_employee(session, employee_id)
        await delete_employee(session, employee, actor_id=access.user.id)
    except EmployeeNotFound:
        raise HTTPException(status_code=404, detail="Employee not found")
    except CannotDeleteSelf:
        raise HTTPException(status_code=409, detail="You cannot delete your own account")
    except EmployeeDeleteFailed:
        raise HTTPException(status_code=409, detail="Employee could not be deleted")
    return Response(status_code=204)

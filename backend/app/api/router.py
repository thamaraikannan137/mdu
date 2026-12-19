from fastapi import APIRouter

from app.api.routes import attendance, auth, company, customers, employees, health, leads, money, portal, roles, users

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(attendance.router)
api_router.include_router(employees.router)
api_router.include_router(customers.router)
api_router.include_router(portal.router)
api_router.include_router(leads.router)
api_router.include_router(company.router)
api_router.include_router(money.router)
api_router.include_router(roles.router)
api_router.include_router(users.router)

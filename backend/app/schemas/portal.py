from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr

from app.schemas.customer_note import CustomerMonthlyNoteRead
from app.schemas.customer_post import CustomerPostMonth, CustomerPostRead
from app.schemas.payment_request import PortalPaymentRead


class PortalCustomerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_name: str
    first_name: str | None
    last_name: str | None
    email: EmailStr | None
    phone: str | None
    video_limit: int
    poster_limit: int


class PortalDashboardRead(BaseModel):
    customer: PortalCustomerRead
    month: str
    videos: int
    posters: int
    instagram: int
    facebook: int
    youtube: int
    note: CustomerMonthlyNoteRead
    recent_posts: list[CustomerPostRead]
    pending_payments: list[PortalPaymentRead]


class PortalProgressRead(CustomerPostMonth):
    video_limit: int
    poster_limit: int

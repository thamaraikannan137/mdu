from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class RoleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str
    permissions: list[str]
    created_at: datetime
    updated_at: datetime
    created_by: UUID | None
    updated_by: UUID | None

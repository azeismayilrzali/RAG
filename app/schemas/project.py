from datetime import datetime
from pydantic import BaseModel


class ProjectCreate(BaseModel):
    name: str
    description: str | None = None
    system_prompt: str | None = None


class ProjectUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    system_prompt: str | None = None


class ProjectOut(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    user_id: int
    name: str
    description: str | None
    system_prompt: str | None
    created_at: datetime

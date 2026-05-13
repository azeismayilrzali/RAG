from datetime import datetime
from pydantic import BaseModel


class DocumentOut(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    project_id: int
    filename: str
    file_type: str
    chunk_count: int
    created_at: datetime

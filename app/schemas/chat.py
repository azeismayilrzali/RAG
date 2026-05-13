from datetime import datetime
from pydantic import BaseModel


class ChatRequest(BaseModel):
    message: str


class TokenUsage(BaseModel):
    model: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    context_window: int
    tokens_remaining: int
    usage_percent: float


class ChatResponse(BaseModel):
    answer: str
    sources: list[str] = []
    token_usage: TokenUsage


class ChatMessageOut(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    role: str
    content: str
    model: str | None
    prompt_tokens: int | None
    completion_tokens: int | None
    total_tokens: int | None
    created_at: datetime


class ChatSessionStats(BaseModel):
    project_id: int
    total_messages: int
    total_prompt_tokens: int
    total_completion_tokens: int
    total_tokens: int
    models_used: list[str]

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.chat import ChatRequest, ChatResponse, ChatMessageOut, ChatSessionStats
from app.services.rag_service import (
    chat_with_project,
    stream_chat_with_project,
    get_chat_history,
    clear_chat_history,
    get_session_stats,
)

router = APIRouter(prefix="/projects/{project_id}/chat", tags=["Chat"])


@router.post("", response_model=ChatResponse)
async def chat(
    project_id: int,
    data: ChatRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await chat_with_project(project_id, current_user.id, data.message, db)


@router.post("/stream")
async def chat_stream(
    project_id: int,
    data: ChatRequest,
    current_user: User = Depends(get_current_user),
):
    return StreamingResponse(
        stream_chat_with_project(project_id, current_user.id, data.message),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/history", response_model=list[ChatMessageOut])
async def history(
    project_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_chat_history(project_id, current_user.id, db, skip, limit)


@router.get("/stats", response_model=ChatSessionStats)
async def stats(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_session_stats(project_id, current_user.id, db)


@router.delete("/history", status_code=204)
async def clear_history(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await clear_chat_history(project_id, current_user.id, db)

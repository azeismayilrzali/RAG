import asyncio
import json
from typing import AsyncGenerator

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage

from app.config import settings
from app.database import AsyncSessionLocal
from app.models.chat import ChatMessage
from app.schemas.chat import ChatResponse, TokenUsage, ChatSessionStats
from app.services.project_service import get_project
from app.services.document_service import _get_chroma_collection

DEFAULT_SYSTEM_PROMPT = (
    "Sen kullanıcının yüklediği belgelere dayalı sorulara cevap veren yardımsever bir asistansın. "
    "Sadece sağlanan belge içeriğine dayanarak cevap ver. "
    "Bilmediğin durumlarda bunu açıkça belirt."
)

HISTORY_LIMIT = 10

CONTEXT_WINDOWS: dict[str, int] = {
    "gpt-5": 1_000_000,
    "gpt-5-mini": 1_000_000,
    "gpt-4.1": 1_000_000,
    "gpt-4.1-mini": 1_000_000,
    "gpt-4.1-nano": 1_000_000,
    "gpt-4o": 128_000,
    "gpt-4o-mini": 128_000,
    "gpt-4-turbo": 128_000,
    "o1": 200_000,
    "o1-mini": 128_000,
    "o3": 200_000,
    "o3-mini": 200_000,
    "o4-mini": 200_000,
}


def _context_window(model: str) -> int:
    for key, size in CONTEXT_WINDOWS.items():
        if model.startswith(key):
            return size
    return 128_000


def _build_llm() -> ChatOpenAI:
    return ChatOpenAI(
        model=settings.chat_model,
        temperature=0.2,
        openai_api_key=settings.openai_api_key,
    )


def _build_streaming_llm() -> ChatOpenAI:
    return ChatOpenAI(
        model=settings.chat_model,
        temperature=0.2,
        openai_api_key=settings.openai_api_key,
        model_kwargs={"stream_options": {"include_usage": True}},
    )


async def chat_with_project(
    project_id: int,
    user_id: int,
    message: str,
    db: AsyncSession,
) -> ChatResponse:
    project = await get_project(project_id, user_id, db)

    # RAG: ilgili chunk'ları getir
    sources: list[str] = []
    context_text = ""
    try:
        vector_store = _get_chroma_collection(project_id)
        docs = vector_store.similarity_search(message, k=5)
        if docs:
            context_text = "\n\n---\n\n".join(d.page_content for d in docs)
            sources = list({d.metadata.get("filename", "") for d in docs if d.metadata.get("filename")})
    except Exception:
        pass

    # Sistem promptu oluştur
    base_prompt = project.system_prompt or DEFAULT_SYSTEM_PROMPT
    if context_text:
        system_content = f"{base_prompt}\n\nAşağıdaki belge bölümlerine dayanarak cevap ver:\n\n{context_text}"
    else:
        system_content = base_prompt

    # Son N mesajı al (chat geçmişi)
    history_result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.project_id == project_id, ChatMessage.user_id == user_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(HISTORY_LIMIT)
    )
    history = list(reversed(history_result.scalars().all()))

    # LangChain mesaj listesi oluştur
    lc_messages = [SystemMessage(content=system_content)]
    for msg in history:
        if msg.role == "user":
            lc_messages.append(HumanMessage(content=msg.content))
        else:
            lc_messages.append(AIMessage(content=msg.content))
    lc_messages.append(HumanMessage(content=message))

    # OpenAI çağrısı
    llm = _build_llm()
    response = await llm.ainvoke(lc_messages)
    answer = str(response.content)

    # Token bilgisini yakala
    raw_usage = response.response_metadata.get("token_usage", {})
    prompt_tokens = int(raw_usage.get("prompt_tokens", 0))
    completion_tokens = int(raw_usage.get("completion_tokens", 0))
    total_tokens = int(raw_usage.get("total_tokens", 0))
    model_used = response.response_metadata.get("model_name", settings.chat_model)

    ctx_window = _context_window(model_used)
    token_usage = TokenUsage(
        model=model_used,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        total_tokens=total_tokens,
        context_window=ctx_window,
        tokens_remaining=max(0, ctx_window - total_tokens),
        usage_percent=round(total_tokens / ctx_window * 100, 2),
    )

    # Kullanıcı mesajını kaydet
    db.add(ChatMessage(project_id=project_id, user_id=user_id, role="user", content=message))
    # Asistan yanıtını token bilgisiyle kaydet
    db.add(ChatMessage(
        project_id=project_id,
        user_id=user_id,
        role="assistant",
        content=answer,
        model=model_used,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        total_tokens=total_tokens,
    ))
    await db.commit()

    return ChatResponse(answer=answer, sources=sources, token_usage=token_usage)


async def get_chat_history(
    project_id: int,
    user_id: int,
    db: AsyncSession,
    skip: int = 0,
    limit: int = 50,
) -> list[ChatMessage]:
    await get_project(project_id, user_id, db)
    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.project_id == project_id, ChatMessage.user_id == user_id)
        .order_by(ChatMessage.created_at.asc())
        .offset(skip)
        .limit(limit)
    )
    return list(result.scalars().all())


async def get_session_stats(project_id: int, user_id: int, db: AsyncSession) -> ChatSessionStats:
    await get_project(project_id, user_id, db)

    # Toplam mesaj sayısı ve token toplamları (sadece assistant mesajları token bilgisi taşır)
    result = await db.execute(
        select(
            func.count(ChatMessage.id),
            func.coalesce(func.sum(ChatMessage.prompt_tokens), 0),
            func.coalesce(func.sum(ChatMessage.completion_tokens), 0),
            func.coalesce(func.sum(ChatMessage.total_tokens), 0),
        ).where(ChatMessage.project_id == project_id, ChatMessage.user_id == user_id)
    )
    total_msgs, prompt_sum, completion_sum, total_sum = result.one()

    # Kullanılan modeller
    models_result = await db.execute(
        select(ChatMessage.model)
        .where(
            ChatMessage.project_id == project_id,
            ChatMessage.user_id == user_id,
            ChatMessage.model.isnot(None),
        )
        .distinct()
    )
    models_used = [row[0] for row in models_result.all()]

    return ChatSessionStats(
        project_id=project_id,
        total_messages=total_msgs,
        total_prompt_tokens=prompt_sum,
        total_completion_tokens=completion_sum,
        total_tokens=total_sum,
        models_used=models_used,
    )


async def clear_chat_history(project_id: int, user_id: int, db: AsyncSession) -> None:
    await get_project(project_id, user_id, db)
    result = await db.execute(
        select(ChatMessage).where(ChatMessage.project_id == project_id, ChatMessage.user_id == user_id)
    )
    for msg in result.scalars().all():
        await db.delete(msg)
    await db.commit()


async def _llm_task(
    lc_messages: list,
    sources: list[str],
    project_id: int,
    user_id: int,
    queue: "asyncio.Queue[str | None]",
) -> None:
    """
    Runs the LLM call and saves the assistant message to DB.
    Runs as an independent asyncio.Task — completes even if the client
    disconnects mid-stream.
    """
    llm = _build_streaming_llm()
    full_answer = ""
    model_used = settings.chat_model
    usage_meta: dict = {}

    try:
        async for chunk in llm.astream(lc_messages):
            if chunk.content:
                full_answer += chunk.content
                await queue.put(
                    f"data: {json.dumps({'type': 'chunk', 'content': chunk.content})}\n\n"
                )
            if getattr(chunk, "usage_metadata", None):
                usage_meta = chunk.usage_metadata  # type: ignore[assignment]
            if chunk.response_metadata.get("model_name"):
                model_used = chunk.response_metadata["model_name"]
    except Exception as exc:
        await queue.put(
            f"data: {json.dumps({'type': 'error', 'message': str(exc)})}\n\n"
        )

    # Always persist the assistant message (even if client already left)
    if full_answer:
        prompt_tokens = int(usage_meta.get("input_tokens", 0))
        completion_tokens = int(usage_meta.get("output_tokens", 0))
        total_tokens = int(usage_meta.get("total_tokens", prompt_tokens + completion_tokens))

        async with AsyncSessionLocal() as db:
            db.add(ChatMessage(
                project_id=project_id,
                user_id=user_id,
                role="assistant",
                content=full_answer,
                model=model_used,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
                total_tokens=total_tokens,
            ))
            await db.commit()

        ctx_window = _context_window(model_used)
        token_usage = TokenUsage(
            model=model_used,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=total_tokens,
            context_window=ctx_window,
            tokens_remaining=max(0, ctx_window - total_tokens),
            usage_percent=round(total_tokens / ctx_window * 100, 2),
        )
        await queue.put(
            f"data: {json.dumps({'type': 'done', 'sources': sources, 'token_usage': token_usage.model_dump()})}\n\n"
        )

    # Sentinel: signal generator to stop
    await queue.put(None)


async def stream_chat_with_project(
    project_id: int,
    user_id: int,
    message: str,
) -> AsyncGenerator[str, None]:
    """
    1. Saves the user message to DB immediately (survives any disconnect).
    2. Fires the LLM call as an independent asyncio.Task — even if the
       browser is closed mid-stream, the assistant reply is still saved.
    3. Yields SSE chunks to the client while the task is running.
    """
    # ── Phase 1: setup (auth, RAG lookup, history, save user message) ──
    async with AsyncSessionLocal() as db:
        project = await get_project(project_id, user_id, db)

        sources: list[str] = []
        context_text = ""
        try:
            vector_store = _get_chroma_collection(project_id)
            docs = vector_store.similarity_search(message, k=5)
            if docs:
                context_text = "\n\n---\n\n".join(d.page_content for d in docs)
                sources = list({
                    d.metadata.get("filename", "")
                    for d in docs if d.metadata.get("filename")
                })
        except Exception:
            pass

        base_prompt = project.system_prompt or DEFAULT_SYSTEM_PROMPT
        system_content = (
            f"{base_prompt}\n\nAnswer based on these document sections:\n\n{context_text}"
            if context_text else base_prompt
        )

        history_result = await db.execute(
            select(ChatMessage)
            .where(ChatMessage.project_id == project_id, ChatMessage.user_id == user_id)
            .order_by(ChatMessage.created_at.desc())
            .limit(HISTORY_LIMIT)
        )
        history = list(reversed(history_result.scalars().all()))

        lc_messages: list = [SystemMessage(content=system_content)]
        for msg in history:
            lc_messages.append(
                HumanMessage(content=msg.content)
                if msg.role == "user"
                else AIMessage(content=msg.content)
            )
        lc_messages.append(HumanMessage(content=message))

        # Save user message BEFORE the LLM call — so it's never lost
        db.add(ChatMessage(project_id=project_id, user_id=user_id, role="user", content=message))
        await db.commit()

    # ── Phase 2: run LLM as an independent task, stream via queue ──
    queue: asyncio.Queue[str | None] = asyncio.Queue()

    # create_task schedules on the running event loop and is NOT tied to
    # the request scope — it will finish even if the client disconnects.
    asyncio.create_task(
        _llm_task(lc_messages, sources, project_id, user_id, queue)
    )

    # Yield SSE events until the task signals completion (None sentinel)
    while True:
        try:
            item = await queue.get()
        except (asyncio.CancelledError, GeneratorExit):
            # Client disconnected — task continues in the background
            return
        if item is None:
            return
        yield item

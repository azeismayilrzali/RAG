# RAG Platform

A full-stack document-based AI assistant application with project management and real-time streaming capabilities. Upload documents, organize them into projects, and chat with an AI assistant that uses Retrieval-Augmented Generation (RAG) to provide contextual answers from your documents.

## Stack

- **Languages:** Python (backend) + TypeScript (frontend)
- **Backend:** FastAPI + SQLAlchemy (async) + ChromaDB
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS + Radix UI
- **AI/ML:** LangChain + OpenAI (GPT models) + ChromaDB vector store
- **Database:** SQLite (with async SQLAlchemy support)
- **Notable Libraries:** 
  - LangChain (orchestration, RAG pipelines)
  - ChromaDB (vector embeddings & similarity search)
  - OpenAI API (chat models + embeddings)
  - Radix UI (accessible component primitives)
  - TanStack Query (server state management)

## How it's organized

```
app/                     Backend application (FastAPI)
  config.py              Environment settings, API keys
  database.py            Async SQLAlchemy setup, SQLite connection
  dependencies.py        Auth dependencies, token validation
  main.py                FastAPI app initialization, middleware, routers
  models/                SQLAlchemy ORM models
    user.py              User accounts, auth credentials
    project.py           Project ownership & metadata
    document.py          Document records, file references
    chat.py              Chat messages, token usage tracking
  routers/               API endpoints (request handlers)
    auth.py              Register, login, token refresh
    projects.py          Create/list/manage projects
    documents.py         Upload/delete documents, chunking
    chat.py              Chat endpoints (both streaming & non-streaming)
  services/              Business logic, integrations
    auth_service.py      Password hashing, JWT token generation
    project_service.py   Project CRUD, ownership validation
    document_service.py  PDF/DOCX parsing, text extraction, chunking
    rag_service.py       RAG pipeline, LLM calls, streaming responses
  schemas/               Pydantic request/response models

frontend/                React TypeScript UI
  src/
    components/          Reusable React components
    pages/               Page-level components (auth, projects, chat)
    api/                 HTTP client, API integration
    hooks/               Custom React hooks
    store/               Zustand state management
    types/               Shared TypeScript interfaces
  vite.config.ts         Vite bundler configuration
  tailwind.config.js     Tailwind CSS design tokens
  package.json           npm dependencies

main.py                  Entry point; runs FastAPI with Uvicorn
start-backend.sh         Shell script to start backend with `uv`
pyproject.toml           Python project metadata, dependencies
uv.lock                  Reproducible dependency lock file
```

**How it fits together:**

1. **Request flow:** Client (browser) sends chat request → React frontend → FastAPI HTTP endpoint
2. **Authentication:** JWT tokens issued on login, validated on each request via `get_current_user` dependency
3. **RAG pipeline:** Document upload → parsing (PDF/DOCX) → text chunking → OpenAI embeddings → ChromaDB storage
4. **Chat flow:** User message → RAG similarity search (top-5 chunks) → construct system prompt with context → stream LLM response via SSE → save to database
5. **Streaming:** Non-blocking SSE stream from backend allows real-time token-by-token responses while LLM task persists independently (survives client disconnect)

## How to run it

### Prerequisites
- Python 3.11+
- Node.js 18+ (for frontend)
- OpenAI API key
- A secret key for JWT signing

### Backend

1. **Create `.env` file** in the repo root:
   ```bash
   OPENAI_API_KEY=sk-...
   SECRET_KEY=your-secret-key-here
   DATABASE_URL=sqlite+aiosqlite:///./rag.db
   CHAT_MODEL=gpt-4o
   EMBEDDING_MODEL=text-embedding-3-large
   ```

2. **Install dependencies** and run:
   ```bash
   # Using uv (fast Python package manager)
   uv sync
   uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   
   # Or use the provided script
   bash start-backend.sh
   ```

   Backend starts at `http://localhost:8000`. API docs available at `http://localhost:8000/docs`.

### Frontend

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```

2. **Start dev server:**
   ```bash
   npm run dev
   ```

   Frontend runs at `http://localhost:5173` by default.

3. **Build for production:**
   ```bash
   npm run build
   ```

## API Overview

### Authentication
- `POST /auth/register` — Create user account
- `POST /auth/login` — Obtain access & refresh tokens
- `POST /auth/refresh` — Refresh expired access token

### Projects
- `POST /projects` — Create new project
- `GET /projects` — List user's projects
- `GET /projects/{id}` — Get project details
- `PUT /projects/{id}` — Update project (name, system prompt)
- `DELETE /projects/{id}` — Delete project

### Documents
- `POST /projects/{id}/documents/upload` — Upload PDF or DOCX file
- `GET /projects/{id}/documents` — List documents in project
- `DELETE /projects/{id}/documents/{doc_id}` — Delete document

### Chat
- `POST /projects/{id}/chat` — Send message, get full response
- `POST /projects/{id}/chat/stream` — Send message, stream response (SSE)
- `GET /projects/{id}/chat/history` — Get chat message history
- `GET /projects/{id}/chat/stats` — Get token usage stats
- `DELETE /projects/{id}/chat/history` — Clear chat history

## Key Features

- **Multi-project organization** — Organize documents by project with custom system prompts
- **RAG search** — Automatically retrieve relevant document chunks before responding
- **Streaming responses** — Real-time token-by-token feedback via Server-Sent Events
- **Chat history** — Full conversation history with token tracking per message
- **Multi-format documents** — Support for PDF and DOCX files
- **Authentication** — User registration and JWT-based access control
- **Token tracking** — Monitor API usage per message (prompt, completion, total tokens)
- **Vector embeddings** — OpenAI embeddings stored locally in ChromaDB

## Development

### Running tests
```bash
# Backend tests (if added)
uv run pytest

# Frontend linting
cd frontend
npm run lint
```

### Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | (required) | OpenAI API key for chat & embeddings |
| `SECRET_KEY` | (required) | JWT signing secret |
| `DATABASE_URL` | `sqlite+aiosqlite:///./rag.db` | SQLAlchemy database URL |
| `CHAT_MODEL` | `gpt-5` | OpenAI model for chat |
| `EMBEDDING_MODEL` | `text-embedding-3-large` | OpenAI model for embeddings |
| `UPLOAD_DIR` | `storage` | Local directory for file storage |
| `CHROMA_DIR` | `chroma_db` | Local directory for ChromaDB |
| `MAX_UPLOAD_SIZE_MB` | `20` | Maximum file upload size |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | JWT access token TTL |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | JWT refresh token TTL |

## Project Structure Notes

- Database tables are auto-created on app startup via SQLAlchemy metadata
- Uploaded files and ChromaDB vectors are persisted locally in `storage/` and `chroma_db/` directories
- All database operations are async for non-blocking I/O
- Chat streaming uses asyncio tasks to persist responses even if client disconnects
- Frontend uses React Router for navigation and Zustand for global state

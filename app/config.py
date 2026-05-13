from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    openai_api_key: str
    secret_key: str
    database_url: str = "sqlite+aiosqlite:///./rag.db"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    upload_dir: str = "storage"
    chroma_dir: str = "chroma_db"
    max_upload_size_mb: int = 20
    chat_model: str = "gpt-5"
    embedding_model: str = "text-embedding-3-large"


settings = Settings()

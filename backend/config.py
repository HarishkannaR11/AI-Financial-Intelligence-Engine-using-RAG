from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    OPENAI_API_KEY: Optional[str] = None
    GROQ_API_KEY: Optional[str] = None
    CHROMA_DB_DIR: str = "../vector_db"
    UPLOAD_DIR: str = "uploads"
    
    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()

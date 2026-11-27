from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Tecnico Pro API"
    app_env: str = "development"
    database_url: str = "sqlite:///./tecnico_pro.db"
    cors_origins: str = "http://localhost:5173"
    dify_base_url: str = ""
    dify_api_key: str = ""
    dify_timeout_seconds: float = 30.0

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()

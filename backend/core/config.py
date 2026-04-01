from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import SecretStr


class Settings(BaseSettings):
    
    # App settings
    PROJECT_NAME: str = "Online Event Booking System"
    APP_VERSION: str = "1.0.0"
    APP_DESCRIPTION: str = "A high-concurrency event booking system built with FastAPI and SQLAlchemy."
    
    # Environment
    IS_DEV: bool = True
    
    # Server settings
    SERVER_HOST: str = "0.0.0.0"
    SERVER_PORT: int = 8000
    
    # API settings
    API_V1_STR: str = "/api/v1"
    
    # Database settings
    DATABASE_URL: str
    
    # Security settings
    SECRET_KEY: str = "729456729456729456729456729456729456729456729456729456729456729456" # Placeholder, override in .env
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 8  # 8 days
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    FORGET_PASSWORD_TOKEN_EXPIRE_HOURS: int = 1
    
    # CORS settings
    CORS_ORIGINS: list[str] = ["http://localhost:5177", "http://localhost:5173", "*"]  
    
    # Email configs
    MAIL_USERNAME: str
    MAIL_PASSWORD: str
    MAIL_FROM: str
    MAIL_PORT: int
    MAIL_SERVER: str
    MAIL_FROM_NAME: str
    MAIL_TLS: bool = False  # Will be set based on port
    MAIL_SSL: bool = True   # Will be set based on port
    
    # Minio settings
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str
    MINIO_SECRET_KEY: str
    
    # Redis/Celery settings
    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"
    
    model_config = SettingsConfigDict(
        env_file = ".env",
        env_file_encoding = "utf-8",
        case_sensitive = True,
        extra = "ignore",
    )
    

settings = Settings()
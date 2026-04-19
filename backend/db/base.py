from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

from core.config import settings

# Create async engine - try psycopg driver as fallback
try:
    engine = create_async_engine(
        settings.DATABASE_URL,
        echo=False,
        pool_pre_ping=True,
        # Future proofing with SQLAlchemy 2.0
        # Remove connect_args to avoid asyncpg compatibility issues
    )
except ImportError as e:
    # Fallback to psycopg if asyncpg fails
    print(f"Warning: asyncpg not available, trying psycopg: {e}")
    from sqlalchemy.ext.asyncio import create_async_engine
    engine = create_async_engine(
        settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql+psycopg://"),
        echo=False,
        pool_pre_ping=True,
    )

# Async session factory
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
)

class Base(DeclarativeBase):
    pass

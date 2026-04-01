"""
Synchronous database session for Celery tasks.
This avoids async event loop issues on Windows.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool

from core.config import settings


# Create sync engine for Celery tasks
sync_engine = create_engine(
    settings.DATABASE_URL.replace("+asyncpg", ""),
    echo=False,
    pool_pre_ping=True,
    poolclass=StaticPool,
    connect_args={
        "check_same_thread": False,
    }
)

# Sync session factory
SyncSessionLocal = sessionmaker(
    bind=sync_engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


def get_sync_db():
    """Get synchronous database session for Celery tasks."""
    return SyncSessionLocal()

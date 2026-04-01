"""
Clean PostgreSQL synchronous database configuration for Celery tasks.
No SQLite-specific options - pure PostgreSQL configuration.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from core.config import settings
from core.logger import logger

# Clean PostgreSQL engine - no SQLite options
postgres_engine = create_engine(
    settings.DATABASE_URL.replace("+asyncpg", ""),  # Remove asyncpg for sync
    pool_pre_ping=True,      # Verify connections before use
    pool_recycle=300,        # Recycle connections every 5 minutes
    echo=False               # Set to True for SQL debugging
)

logger.info("🔧 Using clean PostgreSQL sync engine for Celery tasks")

# Clean PostgreSQL session factory
PostgresSyncSessionLocal = sessionmaker(
    bind=postgres_engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)

def get_postgres_sync_db():
    """Get clean PostgreSQL synchronous database session for Celery tasks."""
    return PostgresSyncSessionLocal()

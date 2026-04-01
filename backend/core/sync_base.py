"""
Synchronous database configuration for Celery tasks.
Handles both SQLite (development) and PostgreSQL (production) correctly.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from core.config import settings
from core.logger import logger

# Conditional connection arguments based on database type
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {
        "check_same_thread": False,
    }
    poolclass = StaticPool
    logger.info("🔧 Using SQLite sync engine with thread-safe configuration")
else:
    # PostgreSQL - no special args needed
    connect_args = {}
    poolclass = None
    logger.info("🔧 Using PostgreSQL sync engine")

# Create synchronous engine
sync_engine = create_engine(
    settings.DATABASE_URL.replace("+asyncpg", ""),  # Remove asyncpg for sync
    connect_args=connect_args,
    poolclass=poolclass,
    pool_pre_ping=True,      # Verify connections before use
    pool_recycle=300,        # Recycle connections every 5 minutes
    echo=False               # Set to True for SQL debugging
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

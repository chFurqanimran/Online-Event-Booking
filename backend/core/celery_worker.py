# Fix for Windows async event loop issues - MUST BE IMPORTED FIRST

import os
import redis
import asyncio
import sys
from celery import Celery
from celery.schedules import crontab
from core.config import settings
from core.logger import logger

# Configure Celery to use Redis as a message broker with explicit configuration
celery = Celery(
    "online_event_booking",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["tasks.v1.tasks", "tasks.v1.email_tasks_sync"],
    # Windows-optimized configuration
    worker_pool="solo",
    broker_connection_retry_on_startup=True,
    broker_connection_max_retries=10,
    broker_connection_retry_delay=5,
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,
    task_soft_time_limit=25 * 60,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    task_default_max_retries=3,
    task_default_retry_delay=60,
)

# Configure Celery Beat schedule for periodic tasks
celery.conf.beat_schedule = {
    'check-expired-reservations': {
        'task': 'check_expired_reservations',
        'schedule': crontab(minute='*/5'),  # Every 5 minutes
    },
}

# Log configuration on startup
logger.info(f"🚀 Celery configured with broker: {celery.conf.broker_url}")
logger.info(f"📊 Result backend: {celery.conf.result_backend}")
logger.info(f"🔧 Worker pool: {celery.conf.worker_pool}")

# Test Redis connection on startup
def test_redis_connection():
    """Test Redis connection and log status."""
    try:
        redis_client = redis.from_url(celery.conf.broker_url)
        redis_client.ping()
        logger.info("✅ Redis connection successful")
        return True
    except Exception as e:
        logger.error(f"❌ Redis connection failed: {e}")
        return False

# Test connection on module import
test_redis_connection()
print(f"📊 Result backend: {settings.CELERY_RESULT_BACKEND}")

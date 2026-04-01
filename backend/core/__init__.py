"""
Core module initialization.
"""

from .celery_worker import celery

__all__ = ['celery']
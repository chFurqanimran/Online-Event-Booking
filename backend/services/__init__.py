"""
Services Package

Contains business logic services for the Online Event Booking System.
"""

from .email_service_production import EmailService, email_service

__all__ = [
    "EmailService",
    "email_service"
]

"""
Email Tasks Module - Synchronous Version for Windows Compatibility

Handles email-related Celery tasks using synchronous SQLAlchemy.
This avoids async event loop issues on Windows.
"""

from celery.schedules import crontab
from celery import shared_task
from fastapi_mail import FastMail, MessageSchema, MessageType, ConnectionConfig
from jinja2 import Environment, FileSystemLoader
import asyncio

from core.logger import logger
from services import email_service
from core.sync_base import get_sync_db
from models.v1 import Booking, User, Event


# Jinja2 environment for template rendering
jinja_env = Environment(loader=FileSystemLoader("templates/v1"))


def run_async_in_sync_context(coro):
    """
    Run an async coroutine in a synchronous context.
    This is safe for Celery tasks on Windows.
    """
    try:
        # Create new event loop for this thread
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        return loop.run_until_complete(coro)
    finally:
        # Clean up the loop
        if 'loop' in locals():
            loop.close()


@shared_task(name="send_welcome_email")
def send_welcome_email_task(user_email: str, username: str):
    """
    Celery task to send welcome email to newly registered user.
    Uses synchronous database access to avoid Windows async issues.
    """
    logger.info(f"Starting welcome email task for {user_email}")
    
    try:
        # Send welcome email using the service (async but safe)
        success = run_async_in_sync_context(
            email_service.send_welcome_email(user_email, username)
        )
        
        if success:
            logger.info(f"Welcome email task completed successfully for {user_email}")
        else:
            logger.error(f"Welcome email task failed for {user_email}")
        
        return success
        
    except Exception as e:
        logger.error(f"Welcome email task error for {user_email}: {str(e)}")
        logger.error(f"Error type: {type(e).__name__}")
        return False


@shared_task(name="send_otp_email")
def send_otp_email(
    to_email: str,
    otp: str,
    expiry_time: int = 60,
    project_name: str = "Online Event Booking System"
):
    """
    Celery task to send OTP email using HTML template.
    Uses synchronous database access to avoid Windows async issues.
    """
    logger.info(f"🔐 OTP EMAIL TASK: Starting for email: {to_email}")
    logger.info(f"🔐 OTP EMAIL TASK: OTP: {otp}, Expiry: {expiry_time}s")
    
    try:
        # Load and render OTP email template
        template = jinja_env.get_template("otp_email.html")
        html_content = template.render(
            otp=otp,
            email=to_email,
            expiry_time=expiry_time,
            project_name=project_name
        )
        
        # Send OTP email using async service in safe context
        success = run_async_in_sync_context(
            email_service.send_email(
                to_email=to_email,
                subject=f"OTP Verification - {project_name}",
                html_content=html_content
            )
        )
        
        if success:
            logger.info(f"🔐 OTP EMAIL TASK: Sent successfully to {to_email}")
            return True
        else:
            logger.error(f"🔐 OTP EMAIL TASK: Failed to send to {to_email}")
            return False
            
    except Exception as e:
        logger.error(f"🔐 OTP EMAIL TASK: Error for {to_email}: {str(e)}")
        return False


@shared_task(name="send_simple_notification")
def send_simple_notification(
    user_email: str,
    subject: str,
    message: str,
    html_content: str = None
):
    """
    Generic task to send simple notification emails.
    """
    try:
        # Use provided HTML or create simple HTML
        body = html_content or f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #4f46e5;">{subject}</h2>
                <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p>{message}</p>
                </div>
                <p style="text-align: center; color: #6b7280; font-size: 14px;">
                    This email was sent by Online Event Booking System.
                </p>
            </div>
        </body>
        </html>
        """
        
        # Send email using async service in safe context
        success = run_async_in_sync_context(
            email_service.send_email(user_email, subject, body)
        )
        
        logger.info(f"Notification email sent successfully to {user_email}")
        return success
        
    except Exception as e:
        logger.error(f"Failed to send notification email to {user_email}: {str(e)}")
        return False


@shared_task(name="send_confirmation_email")
def send_confirmation_email_task(booking_id: str):
    """
    Celery task to send booking confirmation email after receipt verification.
    Uses synchronous database access to avoid Windows async issues.
    """
    logger.info(f"Starting confirmation email task for booking: {booking_id}")
    
    try:
        # Use synchronous database session
        db = get_sync_db()
        
        try:
            # Fetch booking with all required relationships using sync SQLAlchemy
            booking = db.query(Booking).filter(Booking.id == booking_id).first()
            
            if not booking:
                logger.error(f"Booking not found for confirmation email: {booking_id}")
                return False
            
            # Load related objects
            db.refresh(booking, ['user', 'event', 'tickets'])
            
            # Load and render the confirmation email template
            template = jinja_env.get_template("booking_confirmation.html")
            html_content = template.render(
                booking_id=str(booking.id),
                event_name=booking.event.name,
                event_date=booking.event.date,
                event_venue=booking.event.venue,
                num_tickets=booking.num_tickets,
                total_price=booking.total_price,
                user_email=booking.user.email
            )
            
            # Send confirmation email using async service in safe context
            success = run_async_in_sync_context(
                email_service.send_email(
                    to_email=booking.user.email,
                    subject=f"Booking Confirmed - {booking.event.name} 🎉",
                    html_content=html_content
                )
            )
            
            if success:
                logger.info(f"✓ Confirmation email sent successfully to {booking.user.email} for booking {booking_id}")
            else:
                logger.error(f"✗ Failed to send confirmation email to {booking.user.email} for booking {booking_id}")
            
            return success
            
        finally:
            db.close()
            
    except Exception as e:
        logger.error(f"✗ Confirmation email task error for booking {booking_id}: {str(e)}")
        logger.error(f"Error type: {type(e).__name__}")
        return False


@shared_task(name="send_booking_confirmation")
def send_booking_confirmation_email(booking_id: int):
    """
    Task to send booking confirmation email (simplified version without PDF).
    Uses synchronous database access.
    """
    logger.info(f"Starting booking confirmation email task for booking: {booking_id}")
    
    try:
        # Use synchronous database session
        db = get_sync_db()
        
        try:
            # Fetch booking with relationships
            booking = db.query(Booking).filter(Booking.id == booking_id).first()
            
            if not booking:
                logger.error(f"Booking not found for confirmation email: {booking_id}")
                return False
            
            # Load related objects
            db.refresh(booking, ['user', 'event', 'tickets'])
            
            # Create confirmation email content
            html_content = f"""
            <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h1 style="color: #4f46e5; text-align: center;">Booking Confirmed! 🎉</h1>
                    
                    <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h2>Booking Details</h2>
                        <p><strong>Event:</strong> {booking.event.name}</p>
                        <p><strong>Date:</strong> {booking.event.date}</p>
                        <p><strong>Venue:</strong> {booking.event.venue}</p>
                        <p><strong>Number of Tickets:</strong> {booking.num_tickets}</p>
                        <p><strong>Total Price:</strong> ${booking.total_price}</p>
                    </div>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <p style="color: #6b7280;">Your booking has been confirmed. You will receive your e-tickets separately.</p>
                    </div>
                </div>
            </body>
            </html>
            """
            
            # Send email using async service in safe context
            success = run_async_in_sync_context(
                email_service.send_email(
                    booking.user.email,
                    "Booking Confirmed - Online Event Booking System",
                    html_content
                )
            )
            
            logger.info(f"Booking confirmation email sent for booking {booking_id}")
            return success
            
        finally:
            db.close()
            
    except Exception as e:
        logger.error(f"Failed to send booking confirmation email for {booking_id}: {str(e)}")
        return False


# Test function for debugging
def test_email_tasks_sync():
    """Test email tasks functionality in sync context."""
    try:
        # Test welcome email
        success = run_async_in_sync_context(
            email_service.send_welcome_email("test@example.com", "Test User")
        )
        logger.info(f"Welcome email test: {'PASSED' if success else 'FAILED'}")
        
        # Test simple notification
        success2 = send_simple_notification(
            "test@example.com",
            "Test Notification",
            "This is a test notification email."
        )
        logger.info(f"Notification email test: {'PASSED' if success2 else 'FAILED'}")
        
        return success and success2
    except Exception as e:
        logger.error(f"Email tasks test failed: {str(e)}")
        return False


if __name__ == "__main__":
    # Run test if executed directly
    test_email_tasks_sync()


# Periodic task to check for expired reservations
@shared_task(name="check_expired_reservations")
def check_expired_reservations():
    """
    Periodic task to check for expired reservations and release seats.
    Runs every 5 minutes to find and expire bookings past their reservation time.
    """
    logger.info("🕐 EXPIRED RESERVATIONS CHECK: Starting")
    
    try:
        # Use synchronous database session
        db = get_sync_db()
        
        try:
            # Find all bookings that are RESERVED and past their reservation time
            from models.v1 import Booking, Event, Ticket
            from enums.v1 import BookingStatus, TicketStatus
            from sqlalchemy import and_
            from datetime import datetime, timedelta
            from zoneinfo import ZoneInfo
            
            expired_bookings = db.query(Booking).filter(
                and_(
                    Booking.status == BookingStatus.RESERVED,
                    Booking.reserved_until < datetime.now(ZoneInfo("Asia/Karachi"))
                )
            ).all()
            
            logger.info(f"🕐 Found {len(expired_bookings)} expired reservations")
            
            for booking in expired_bookings:
                logger.info(f"🕐 Processing expired booking: {booking.id}")
                
                # Get the event to release seats back
                event = db.query(Event).filter(Event.id == booking.event_id).first()
                if event:
                    # Release seats back to event
                    old_seats = event.available_seats
                    event.available_seats += booking.num_tickets
                    new_seats = event.available_seats
                    
                    logger.info(f"🕐 Seats released: {old_seats} -> {new_seats} (+{booking.num_tickets})")
                    
                    # Update associated tickets to CANCELLED status (not EXPIRED)
                    db.query(Ticket).filter(Ticket.booking_id == booking.id).update(
                        {"status": TicketStatus.CANCELLED}
                    )
                    
                    logger.info(f"🕐 Updated {booking.num_tickets} tickets to CANCELLED status")
                
                # Update booking status to EXPIRED
                booking.status = BookingStatus.EXPIRED
                logger.info(f"🕐 Booking {booking.id} status changed to EXPIRED")
            
            # Commit all changes
            db.commit()
            logger.info(f"🕐 Successfully processed {len(expired_bookings)} expired reservations")
            
        finally:
            db.close()
            
    except Exception as e:
        logger.error(f"🕐 ERROR in expired reservations check: {str(e)}")
        return False
    
    logger.info("🕐 EXPIRED RESERVATIONS CHECK: Completed")
    return True

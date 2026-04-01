"""
Email Tasks Module - Clean PostgreSQL Compatible for Celery
Handles email-related Celery tasks using clean PostgreSQL synchronous SQLAlchemy.
No SQLite-specific options - pure PostgreSQL configuration.
"""

from celery import shared_task
from jinja2 import Environment, FileSystemLoader
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from core.logger import logger
from core.postgres_sync import PostgresSyncSessionLocal
from services import email_service
from models.v1 import Booking, User, Event

# Jinja2 environment for template rendering
jinja_env = Environment(loader=FileSystemLoader("templates/v1"))


def _send_email_sync(to_email: str, subject: str, html_content: str) -> bool:
    """
    Minimal async wrapper for sending email from sync context.
    Safe for Celery tasks on Windows with PostgreSQL.
    """
    try:
        import asyncio
        
        # Get or create event loop
        try:
            loop = asyncio.get_running_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
        
        # Run the async email function
        return loop.run_until_complete(
            email_service.send_email(
                to_email=to_email,
                subject=subject,
                html_content=html_content
            )
        )
        
    except Exception as e:
        logger.error(f"❌ Email sending error: {str(e)}")
        return False


@shared_task(name="send_welcome_email")
def send_welcome_email_task(user_email: str, username: str):
    """
    Celery task to send welcome email to newly registered user.
    Uses synchronous database session for Celery compatibility.
    """
    logger.info(f"🚀 Starting welcome email task for {user_email}")
    
    try:
        # Create welcome email content
        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h1 style="color: #4f46e5; text-align: center;">Welcome to Event Booking! 🎉</h1>
                
                <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h2>Hello {username}!</h2>
                    <p>Welcome to our event booking platform. We're excited to have you join us!</p>
                    <p>You can now:</p>
                    <ul>
                        <li>Browse upcoming events</li>
                        <li>Book tickets securely</li>
                        <li>Manage your bookings</li>
                        <li>Receive email confirmations</li>
                    </ul>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="http://localhost:8000/api/v1/events" 
                       style="background-color: #4f46e5; color: white; padding: 12px 24px; 
                              text-decoration: none; border-radius: 6px; display: inline-block;">
                        Browse Events
                    </a>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <p style="color: #6b7280;">If you have any questions, feel free to contact us.</p>
                    <p style="color: #6b7280;">Best regards,<br>The Event Booking Team</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        # Send welcome email
        success = _send_email_sync(
            to_email=user_email,
            subject="Welcome to Event Booking! 🎉",
            html_content=html_content
        )
        
        if success:
            logger.info(f"✅ Welcome email sent successfully to {user_email}")
        else:
            logger.error(f"❌ Failed to send welcome email to {user_email}")
        
        return success
        
    except Exception as e:
        logger.error(f"❌ Welcome email task error for {user_email}: {str(e)}")
        return False


@shared_task(name="send_booking_confirmation")
def send_booking_confirmation_email(booking_id: str):
    """
    Task to send booking confirmation email (simplified version without PDF).
    Uses clean PostgreSQL synchronous database session for Celery compatibility.
    """
    logger.info(f"🚀 Starting booking confirmation task for booking: {booking_id}")
    
    try:
        # Get clean PostgreSQL sync database session
        db = PostgresSyncSessionLocal()
        
        try:
            # Query booking with all relationships using sync SQLAlchemy
            query = select(Booking).where(Booking.id == booking_id).options(
                selectinload(Booking.user),
                selectinload(Booking.event),
                selectinload(Booking.tickets)
            )
            result = db.execute(query)
            booking = result.scalar_one_or_none()
            
            if not booking:
                logger.error(f"❌ Booking not found for confirmation email: {booking_id}")
                return False
            
            logger.info(f"📧 Sending confirmation email to {booking.user.email} for booking {booking_id}")
            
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
                        <p><strong>Booking ID:</strong> {booking.id}</p>
                    </div>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <p style="color: #6b7280;">Your booking has been confirmed. You will receive your e-tickets separately.</p>
                        <p style="color: #6b7280;">Please present this booking ID at the venue: <strong>{booking.id}</strong></p>
                    </div>
                </div>
            </body>
            </html>
            """
            
            # Send email using minimal async wrapper
            success = _send_email_sync(
                to_email=booking.user.email,
                subject=f"Booking Confirmed - {booking.event.name} 🎉",
                html_content=html_content
            )
            
            if success:
                logger.info(f"✅ Booking confirmation email sent to {booking.user.email} for booking {booking_id}")
            else:
                logger.error(f"❌ Failed to send confirmation email to {booking.user.email} for booking {booking_id}")
            
            return success
            
        finally:
            db.close()
            
    except Exception as e:
        logger.error(f"❌ Booking confirmation task error for booking {booking_id}: {str(e)}")
        logger.error(f"Error type: {type(e).__name__}")
        return False


@shared_task(name="send_confirmation_email")
def send_confirmation_email_task(booking_id: str):
    """
    Celery task to send booking confirmation email after receipt verification.
    Uses clean PostgreSQL synchronous database session for Celery compatibility.
    """
    logger.info(f"🚀 Starting confirmation email task for booking: {booking_id}")
    
    try:
        # Get clean PostgreSQL sync database session
        db = PostgresSyncSessionLocal()
        
        try:
            # Query booking with all relationships (synchronous)
            query = select(Booking).where(Booking.id == booking_id).options(
                selectinload(Booking.user),
                selectinload(Booking.event),
                selectinload(Booking.tickets)
            )
            result = db.execute(query)
            booking = result.scalar_one_or_none()
            
            if not booking:
                logger.error(f"❌ Booking not found for confirmation email: {booking_id}")
                return False
            
            logger.info(f"📧 Sending confirmation email to {booking.user.email} for booking {booking_id}")
            
            # Create email content using template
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
            
            # Send email using minimal async wrapper
            success = _send_email_sync(
                to_email=booking.user.email,
                subject=f"Booking Confirmed - {booking.event.name} 🎉",
                html_content=html_content
            )
            
            if success:
                logger.info(f"✅ Confirmation email sent successfully to {booking.user.email} for booking {booking_id}")
            else:
                logger.error(f"❌ Failed to send confirmation email to {booking.user.email} for booking {booking_id}")
            
            return success
            
        finally:
            db.close()
            
    except Exception as e:
        logger.error(f"❌ Confirmation email task error for booking {booking_id}: {str(e)}")
        logger.error(f"Error type: {type(e).__name__}")
        return False


@shared_task(name="send_simple_notification")
def send_simple_notification(user_email: str, subject: str, message: str):
    """
    Celery task to send simple notification email.
    Uses synchronous database session for Celery compatibility.
    """
    logger.info(f"🚀 Starting notification email task for {user_email}")
    
    try:
        # Create notification email content
        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h1 style="color: #4f46e5; text-align: center;">{subject}</h1>
                
                <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p>{message}</p>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <p style="color: #6b7280;">Best regards,<br>The Event Booking Team</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        # Send notification email
        success = _send_email_sync(
            to_email=user_email,
            subject=subject,
            html_content=html_content
        )
        
        if success:
            logger.info(f"✅ Notification email sent successfully to {user_email}")
        else:
            logger.error(f"❌ Failed to send notification email to {user_email}")
        
        return success
        
    except Exception as e:
        logger.error(f"❌ Notification email task error for {user_email}: {str(e)}")
        return False


# Test function
async def test_email_tasks():
    """Test email tasks functionality."""
    try:
        # Test welcome email
        success = await email_service.send_welcome_email("test@example.com", "Test User")
        logger.info(f"Welcome email test: {'PASSED' if success else 'FAILED'}")
        
        # Test simple notification
        success2 = await send_simple_notification(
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
    import asyncio
    asyncio.run(test_email_tasks())

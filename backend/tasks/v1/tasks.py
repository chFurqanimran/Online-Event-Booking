import os
from celery import shared_task
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from jinja2 import Environment, FileSystemLoader
from io import BytesIO

from core.config import settings
from core.logger import logger
from models.v1 import Booking, Ticket, Event, User
from db.base import AsyncSessionLocal
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import asyncio
from services import email_service
from services.email_service_production import EmailService


# Email configuration
mail_conf = ConnectionConfig(
    MAIL_USERNAME=settings.MAIL_USERNAME,
    MAIL_PASSWORD=settings.MAIL_PASSWORD,
    MAIL_FROM=settings.MAIL_FROM,
    MAIL_PORT=settings.MAIL_PORT,
    MAIL_SERVER=settings.MAIL_SERVER,
    MAIL_FROM_NAME=settings.MAIL_FROM_NAME,
    MAIL_STARTTLS=settings.MAIL_TLS,
    MAIL_SSL_TLS=settings.MAIL_SSL,
    USE_CREDENTIALS=True,
    VALIDATE_CERTS=True,
    TEMPLATE_FOLDER="templates/v1"
)


def get_async_db():
    return AsyncSessionLocal()


@shared_task(name="send_booking_confirmation_email")
def send_booking_confirmation_email(booking_id: str):
    """
    Celery task to send booking confirmation email after receipt verification.
    Uses synchronous database session for Celery compatibility.
    """
    logger.info(f"🚀 Starting booking confirmation task for booking: {booking_id}")
    
    try:
        # Use synchronous database session for Celery compatibility
        from core.sync_base import get_sync_db
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload
        from models.v1 import Booking, User, Event
        
        # Get sync database session
        db = get_sync_db()
        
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
            
            # Create email content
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
            
            # Send email using EmailService
            from services.email_service_production import EmailService
            email_service_instance = EmailService()
            
            # Import asyncio for running async function in sync context
            import asyncio
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
            try:
                success = loop.run_until_complete(
                    email_service_instance.send_email(
                        to_email=booking.user.email,
                        subject=f"Booking Confirmed - {booking.event.name} 🎉",
                        html_content=html_content
                    )
                )
                
                if success:
                    logger.info(f"✅ Confirmation email sent successfully to {booking.user.email} for booking {booking_id}")
                else:
                    logger.error(f"❌ Failed to send confirmation email to {booking.user.email} for booking {booking_id}")
                
                return success
                
            finally:
                loop.close()
                
        finally:
            db.close()
            
    except Exception as e:
        logger.error(f"❌ Confirmation email task error for booking {booking_id}: {str(e)}")
        logger.error(f"Error type: {type(e).__name__}")
        return False
            


@shared_task(name="generate_and_send_pdf_ticket")
def generate_and_send_pdf_ticket(booking_id: str):
    """
    Celery task to send PDF ticket email with booking details.
    Uses synchronous database session for Celery compatibility.
    """
    logger.info(f"🚀 Starting PDF ticket task for booking: {booking_id}")
    
    try:
        # Use synchronous database session for Celery compatibility
        from core.sync_base import get_sync_db
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload
        from models.v1 import Booking, User, Event
        
        # Get sync database session
        db = get_sync_db()
        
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
                logger.error(f"❌ Booking {booking_id} not found for PDF ticket")
                return False
            
            logger.info(f"📧 Sending PDF ticket email to {booking.user.email} for booking {booking_id}")
            
            # Create ticket email content
            html_content = f"""
            <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h1 style="color: #4f46e5; text-align: center;">Your Event Tickets 🎫</h1>
                    
                    <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h2>Booking Details</h2>
                        <p><strong>Event:</strong> {booking.event.name}</p>
                        <p><strong>Date:</strong> {booking.event.date}</p>
                        <p><strong>Venue:</strong> {booking.event.venue}</p>
                        <p><strong>Number of Tickets:</strong> {booking.num_tickets}</p>
                        <p><strong>Total Price:</strong> ${booking.total_price}</p>
                        <p><strong>Booking ID:</strong> {booking.id}</p>
                    </div>
                    
                    <div style="background-color: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3>🎫 Your Tickets</h3>
                        {"".join([f'<p><strong>Ticket {i+1}:</strong> {ticket.seat_number} (Code: {ticket.ticket_code})</p>' for i, ticket in enumerate(booking.tickets)])}
                    </div>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <p style="color: #6b7280;">Please present this booking ID at the venue: <strong>{booking.id}</strong></p>
                        <p style="color: #6b7280;">Save this email for your records.</p>
                    </div>
                </div>
            </body>
            </html>
            """
            
            # Send email using EmailService
            from services.email_service_production import EmailService
            email_service_instance = EmailService()
            
            # Import asyncio for running async function in sync context
            import asyncio
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
            try:
                success = loop.run_until_complete(
                    email_service_instance.send_email(
                        to_email=booking.user.email,
                        subject=f"Your Tickets: {booking.event.name} 🎫",
                        html_content=html_content
                    )
                )
                
                if success:
                    logger.info(f"✅ PDF ticket email sent to {booking.user.email} for booking {booking_id}")
                else:
                    logger.error(f"❌ Failed to send PDF ticket email to {booking.user.email} for booking {booking_id}")
                
                return success
                
            finally:
                loop.close()
                
        finally:
            db.close()
            
    except Exception as e:
        logger.error(f"❌ PDF ticket task error for booking {booking_id}: {str(e)}")
        logger.error(f"Error type: {type(e).__name__}")
        return False


@shared_task(name="send_welcome_email")
def send_welcome_email_task(user_email: str, username: str):
    """
    Celery task to send welcome email to newly registered user.
    """
    logger.info(f"🚀 Starting welcome email task for {user_email}")
    
    try:
        loop = asyncio.get_event_loop()
        if loop.is_closed():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
        async def _send_welcome():
            try:
                email_service_instance = EmailService()
                success = await email_service_instance.send_welcome_email(user_email, username)
                if success:
                    logger.info(f"✅ Welcome email task completed for {user_email}")
                else:
                    logger.error(f"❌ Welcome email task failed for {user_email}")
                return success
            except Exception as e:
                logger.error(f"❌ Welcome email task error for {user_email}: {str(e)}")
                return False
    
        result = loop.run_until_complete(_send_welcome())
        logger.info(f"🎯 Welcome email task completed for {user_email}: {result}")
        return result
        
    except Exception as e:
        logger.error(f"❌ Welcome email task error for {user_email}: {str(e)}")
        logger.error(f"Error type: {type(e).__name__}")
        return False

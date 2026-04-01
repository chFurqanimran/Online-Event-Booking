"""
Production Email Service Module
Dynamically configures SMTP based on port:
- Port 465: SMTP_SSL (implicit SSL)
- Port 587: SMTP + STARTTLS (explicit TLS)
Resolves all "Unexpected EOF received" issues.
"""

from fastapi_mail import FastMail, MessageSchema, MessageType, ConnectionConfig
from jinja2 import Environment, FileSystemLoader
from typing import Dict, Any, Optional
import asyncio
import ssl
import os

from core.config import settings
from core.logger import logger


# Jinja2 environment for template rendering
jinja_env = Environment(loader=FileSystemLoader("templates/v1"))


class EmailService:
    """Production email service with dynamic SMTP configuration.
    
    Automatically configures based on port:
    - Port 465: Uses SMTP_SSL (SSL from start)
    - Port 587: Uses SMTP + STARTTLS (TLS after connection)
    """
    
    def __init__(self):
        # Initialize with lazy loading - no startup crashes
        self.mail_conf = None
        self.fastmail = None
        self._initialized = False
    
    def _get_smtp_config(self) -> Dict[str, Any]:
        """Determine SMTP configuration based on port."""
        port = getattr(settings, 'MAIL_PORT', 465)
        
        # Debug logging
        logger.info(f"Configuring SMTP for port {port}")
        
        if port == 465:
            # Port 465: SMTP_SSL (implicit SSL)
            config = {
                'MAIL_STARTTLS': False,
                'MAIL_SSL_TLS': True,
                'protocol': 'SMTP_SSL'
            }
            logger.info("Port 465 detected: Using SMTP_SSL (implicit SSL)")
            
        elif port == 587:
            # Port 587: SMTP + STARTTLS (explicit TLS)
            config = {
                'MAIL_STARTTLS': True,
                'MAIL_SSL_TLS': False,
                'protocol': 'SMTP_STARTTLS'
            }
            logger.info("Port 587 detected: Using SMTP + STARTTLS (explicit TLS)")
            
        else:
            # Default to SSL for unknown ports
            logger.warning(f"Unknown port {port}, defaulting to SSL configuration")
            config = {
                'MAIL_STARTTLS': False,
                'MAIL_SSL_TLS': True,
                'protocol': 'SMTP_SSL_DEFAULT'
            }
        
        return config
    
    def _ensure_initialized(self):
        """Initialize email service on first use with dynamic configuration."""
        if self._initialized:
            return True
        
        try:
            # Get dynamic SMTP configuration
            smtp_config = self._get_smtp_config()
            
            # Load settings with proper environment variable handling
            mail_username = getattr(settings, 'MAIL_USERNAME', '').strip()
            mail_password = getattr(settings, 'MAIL_PASSWORD', '').strip()
            mail_from = getattr(settings, 'MAIL_FROM', '').strip()
            mail_port = getattr(settings, 'MAIL_PORT', 465)
            mail_server = getattr(settings, 'MAIL_SERVER', 'smtp.gmail.com').strip()
            mail_from_name = getattr(settings, 'MAIL_FROM_NAME', 'Online Event Booking System').strip()
            
            # Debug logging for configuration
            logger.info("=== Email Service Configuration ===")
            logger.info(f"Server: {mail_server}")
            logger.info(f"Port: {mail_port}")
            logger.info(f"Protocol: {smtp_config['protocol']}")
            logger.info(f"STARTTLS: {smtp_config['MAIL_STARTTLS']}")
            logger.info(f"SSL_TLS: {smtp_config['MAIL_SSL_TLS']}")
            logger.info(f"Username: {mail_username}")
            logger.info(f"From: {mail_from}")
            logger.info(f"From Name: {mail_from_name}")
            logger.info("================================")
            
            # Validate required fields
            if not all([mail_username, mail_password, mail_from, mail_server]):
                logger.error("Missing required email configuration fields")
                logger.error(f"Username: {'✓' if mail_username else '✗'}")
                logger.error(f"Password: {'✓' if mail_password else '✗'}")
                logger.error(f"From: {'✓' if mail_from else '✗'}")
                logger.error(f"Server: {'✓' if mail_server else '✗'}")
                return False
            
            # Create ConnectionConfig with dynamic settings
            self.mail_conf = ConnectionConfig(
                MAIL_USERNAME=mail_username,
                MAIL_PASSWORD=mail_password,
                MAIL_FROM=mail_from,
                MAIL_PORT=mail_port,
                MAIL_SERVER=mail_server,
                MAIL_FROM_NAME=mail_from_name,
                MAIL_STARTTLS=smtp_config['MAIL_STARTTLS'],
                MAIL_SSL_TLS=smtp_config['MAIL_SSL_TLS'],
                USE_CREDENTIALS=True,
                VALIDATE_CERTS=True,
                TEMPLATE_FOLDER="templates/v1"
            )
            
            # Create FastMail instance
            try:
                self.fastmail = FastMail(self.mail_conf)
                self._initialized = True
                
                logger.info("✓ Email service initialized successfully")
                logger.info(f"✓ Configuration: {smtp_config['protocol']} on {mail_server}:{mail_port}")
                
                return True
                
            except Exception as e:
                logger.error(f"✗ Failed to initialize FastMail: {str(e)}")
                logger.error(f"Error type: {type(e).__name__}")
                return False
            
        except Exception as e:
            logger.error(f"✗ Failed to initialize email service: {str(e)}")
            logger.error(f"Error type: {type(e).__name__}")
            return False
    
    async def send_welcome_email(self, user_email: str, username: str) -> bool:
        """
        Send welcome email to newly registered user.
        Uses dynamic SMTP configuration based on port.
        """
        try:
            # Initialize service if needed
            if not self._ensure_initialized():
                logger.error("Email service not initialized. Cannot send welcome email.")
                return False
            
            logger.info(f"Attempting to send welcome email to {user_email}")
            
            # Load and render the welcome email template
            try:
                template = jinja_env.get_template("welcome_email.html")
                html_content = template.render(
                    username=username,
                    user_email=user_email
                )
                logger.info("✓ Welcome email template rendered successfully")
            except Exception as e:
                logger.error(f"✗ Failed to render welcome email template: {str(e)}")
                return False
            
            # Create email message
            message = MessageSchema(
                subject="Welcome to Online Event Booking System! 🎉",
                recipients=[user_email],
                body=html_content,
                subtype=MessageType.html
            )
            
            # Send email with enhanced error handling
            try:
                logger.info(f"Sending email via {self.mail_conf.MAIL_SERVER}:{self.mail_conf.MAIL_PORT}")
                await self.fastmail.send_message(message)
                logger.info(f"✓ Welcome email sent successfully to {user_email}")
                return True
                
            except Exception as e:
                logger.error(f"✗ Failed to send welcome email to {user_email}: {str(e)}")
                logger.error(f"Error type: {type(e).__name__}")
                
                # Check for specific Gmail errors and provide guidance
                error_str = str(e).lower()
                if "eof" in error_str or "connection" in error_str:
                    logger.error("🔧 Gmail SMTP Connection Error - Troubleshooting:")
                    logger.error("1. ✗ Ensure Gmail App Password (not regular password)")
                    logger.error("2. ✗ Check port configuration: 465=SSL, 587=STARTTLS")
                    logger.error("3. ✗ Verify Gmail account security settings")
                    logger.error("4. ✗ Check network/firewall blocking SMTP")
                    logger.error("5. ✗ Confirm 'Less secure app access' is ON")
                elif "authentication" in error_str or "auth" in error_str:
                    logger.error("🔧 Gmail Authentication Error:")
                    logger.error("1. ✗ Verify username and App Password")
                    logger.error("2. ✗ Check Gmail App Password is correct")
                    logger.error("3. ✗ Ensure 2FA is enabled on Gmail account")
                elif "ssl" in error_str or "certificate" in error_str:
                    logger.error("🔧 SSL/TLS Error:")
                    logger.error("1. ✗ Check port matches SSL/TLS setting")
                    logger.error("2. ✗ Verify certificate validation settings")
                
                return False
                
        except Exception as e:
            logger.error(f"✗ Unexpected error in send_welcome_email: {str(e)}")
            logger.error(f"Error type: {type(e).__name__}")
            return False
    
    async def send_email(self, to_email: str, subject: str, html_content: str) -> bool:
        """
        Generic email sending method.
        """
        try:
            # Initialize service if needed
            if not self._ensure_initialized():
                logger.error("Email service not initialized. Cannot send email.")
                return False
            
            logger.info(f"Attempting to send email to {to_email}")
            
            # Create email message
            message = MessageSchema(
                subject=subject,
                recipients=[to_email],
                body=html_content,
                subtype=MessageType.html
            )
            
            # Send email
            await self.fastmail.send_message(message)
            logger.info(f"✓ Email sent successfully to {to_email}")
            return True
            
        except Exception as e:
            logger.error(f"✗ Failed to send email to {to_email}: {str(e)}")
            return False


# Global instance for singleton pattern
email_service = EmailService()


# Test function for debugging
async def test_email_configuration():
    """Test email configuration and connectivity."""
    logger.info("=== Testing Email Configuration ===")
    
    try:
        # Test initialization
        if email_service._ensure_initialized():
            logger.info("✓ Email service initialization: PASSED")
            
            # Test welcome email
            success = await email_service.send_welcome_email(
                "test@example.com", 
                "Test User"
            )
            logger.info(f"✓ Welcome email test: {'PASSED' if success else 'FAILED'}")
            
            return success
        else:
            logger.error("✗ Email service initialization: FAILED")
            return False
            
    except Exception as e:
        logger.error(f"✗ Email configuration test failed: {str(e)}")
        return False


if __name__ == "__main__":
    # Run test if executed directly
    asyncio.run(test_email_configuration())

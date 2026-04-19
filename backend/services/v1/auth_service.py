"""
Auth Service Module
Contains all business logic for authentication operations including:
- User registration and login
- Token generation and verification
- Password reset with OTP
- Email verification
"""

from datetime import timedelta
from typing import Optional
import secrets
import redis

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.security import (
    get_password_hash, verify_password, create_access_token
)
from core.logger import logger
from models.v1 import User
from schemas.v1 import (
    UserCreate, UserOut, Token, UserVerify, 
    ForgotPassword, VerifyOTP, ResetPassword
)
from enums.v1 import UserRole
from core.config import settings


class AuthService:
    """Service class for all authentication business logic operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def register_user(self, user_in: UserCreate) -> UserOut:
        """
        Register a new user account.
        """
        # Check if user already exists
        query = select(User).where(User.email == user_in.email)
        result = await self.db.execute(query)
        if result.scalar_one_or_none():
            from fastapi import HTTPException, status
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user with this email already exists."
            )
        
        # Create new user
        new_user = User(
            email=user_in.email,
            password_hash=get_password_hash(user_in.password),
            role=UserRole.USER,
            verified=False
        )
        self.db.add(new_user)
        await self.db.commit()
        await self.db.refresh(new_user)
        
        # Trigger Celery task to send welcome email
        try:
            from tasks.v1.email_tasks import send_welcome_email_task
            from core.celery_worker import celery
            
            # Log broker URL for debugging
            logger.info(f"Celery broker URL: {celery.conf.broker_url}")
            
            # Extract username from email (part before @) and capitalize first letter
            username = user_in.email.split('@')[0].replace('.', ' ').title()
            
            # Queue the task
            result = send_welcome_email_task.delay(new_user.email, username)
            logger.info(f"Welcome email task queued successfully for user: {new_user.email}")
            logger.info(f"Task ID: {result.id}, Status: {result.status}")
            
        except Exception as e:
            logger.error(f"Failed to queue welcome email task for {new_user.email}: {str(e)}")
            logger.error(f"Exception type: {type(e).__name__}")
            # Don't fail the registration if email fails
        
        # Trigger Celery task to send verification email (when implemented)
        # from tasks.v1.email_tasks import send_verification_email
        # send_verification_email.delay(new_user.id)
        
        return new_user
    
    async def authenticate_user(self, email: str, password: str) -> Optional[User]:
        """
        Authenticate user with email and password.
        """
        query = select(User).where(User.email == email)
        result = await self.db.execute(query)
        user = result.scalar_one_or_none()
        
        if not user or not verify_password(password, user.password_hash):
            return None
        
        return user
    
    async def create_access_token_for_user(self, user: User) -> Token:
        """
        Create JWT access token for authenticated user.
        """
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": user.email, "role": user.role},
            expires_delta=access_token_expires
        )
        
        return {"access_token": access_token, "token_type": "bearer"}
    
    async def verify_email(self, verify_in: UserVerify) -> dict:
        """
        Verify user email address.
        """
        # Token verification logic (implement as needed)
        return {"message": "Email verification logic to be implemented"}
    
    async def forgot_password(self, request: ForgotPassword) -> dict:
        """
        Generate and send OTP for password reset.
        """
        try:
            # Check if user exists
            query = select(User).where(User.email == request.email)
            result = await self.db.execute(query)
            user = result.scalar_one_or_none()
            
            if not user:
                # Don't reveal if user exists or not for security
                logger.info(f"Password reset requested for non-existent email: {request.email}")
                return {"message": "If an account with this email exists, an OTP has been sent."}
            
            # Generate 6-digit OTP
            otp = secrets.token_hex(3)[:6].upper()  # 6 characters, converted to uppercase
            
            # Store OTP in Redis with 60 seconds expiry
            redis_client = redis.from_url(settings.REDIS_URL)
            otp_key = f"otp:{request.email}"
            redis_client.setex(otp_key, 60, otp)  # 60 seconds expiry
            
            logger.info(f"OTP generated for {request.email}: {otp}")
            
            # Send OTP email using Celery task with HTML template
            try:
                from tasks.v1.email_tasks_sync import send_otp_email
                from core.celery_worker import celery
                
                # Queue email task using Celery with template parameters
                result = send_otp_email.delay(
                    to_email=request.email,
                    otp=otp,
                    expiry_time=60,  # 60 seconds expiry
                    project_name="Online Event Booking System"
                )
                
                logger.info(f"OTP email task queued successfully for {request.email}")
                logger.info(f"Task ID: {result.id}")
                
                return {"message": "If an account with this email exists, an OTP has been sent."}
                    
            except Exception as email_error:
                logger.error(f"Error queuing OTP email task: {str(email_error)}")
                from fastapi import HTTPException, status
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Failed to send OTP email. Please try again."
                )
                
        except Exception as e:
            logger.error(f"Error in forgot-password service: {str(e)}")
            from fastapi import HTTPException, status
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Internal server error. Please try again."
            )
    
    async def verify_otp(self, request: VerifyOTP) -> dict:
        """
        Verify OTP for password reset.
        """
        try:
            # Check if user exists
            query = select(User).where(User.email == request.email)
            result = await self.db.execute(query)
            user = result.scalar_one_or_none()
            
            if not user:
                from fastapi import HTTPException, status
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User with this email not found."
                )
            
            # Verify OTP from Redis
            redis_client = redis.from_url(settings.REDIS_URL)
            otp_key = f"otp:{request.email}"
            stored_otp = redis_client.get(otp_key)
            
            if not stored_otp:
                from fastapi import HTTPException, status
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="OTP has expired or was never generated."
                )
            
            if stored_otp.decode('utf-8').upper() != request.otp.upper():
                from fastapi import HTTPException, status
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid OTP. Please check and try again."
                )
            
            # OTP is valid, delete it from Redis
            redis_client.delete(otp_key)
            
            logger.info(f"OTP verified successfully for {request.email}")
            
            return {"message": "OTP verified successfully. You can now reset your password."}
            
        except Exception as e:
            logger.error(f"Error in verify-otp service: {str(e)}")
            from fastapi import HTTPException, status
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Internal server error. Please try again."
            )
    
    async def reset_password(self, request: ResetPassword) -> dict:
        """
        Reset password using verified OTP.
        """
        try:
            # Validate passwords match
            if request.new_password != request.confirm_password:
                from fastapi import HTTPException, status
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="New password and confirm password do not match."
                )
            
            # Check if user exists
            query = select(User).where(User.email == request.email)
            result = await self.db.execute(query)
            user = result.scalar_one_or_none()
            
            if not user:
                from fastapi import HTTPException, status
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User with this email not found."
                )
            
            # Verify OTP from Redis (double verification)
            redis_client = redis.from_url(settings.REDIS_URL)
            otp_key = f"otp:{request.email}"
            stored_otp = redis_client.get(otp_key)
            
            if not stored_otp or stored_otp.decode('utf-8').upper() != request.otp.upper():
                from fastapi import HTTPException, status
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid or expired OTP. Please request a new OTP."
                )
            
            # Update user password
            user.password_hash = get_password_hash(request.new_password)
            await self.db.commit()
            
            # Clean up OTP from Redis
            redis_client.delete(otp_key)
            
            logger.info(f"Password reset successfully for {request.email}")
            
            return {"message": "Password has been reset successfully. You can now login with your new password."}
            
        except Exception as e:
            logger.error(f"Error in reset-password service: {str(e)}")
            await self.db.rollback()
            from fastapi import HTTPException, status
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Internal server error. Please try again."
            )

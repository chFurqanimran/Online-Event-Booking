from typing import Annotated, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr, Field
from datetime import timedelta
import secrets
import redis

from core.config import settings
from core.security import get_current_user, get_password_hash, create_token, decode_token
from enums.v1 import TokenType, UserRole
from core.security import get_current_user
from db.deps import get_db
from services.v1.auth_service import AuthService
from services.email_service_production import EmailService, jinja_env
from schemas.v1 import (
    UserCreate, UserOut, Token, UserVerify, 
    ForgotPassword, VerifyOTP, ResetPassword
)
from models.v1 import User
from core.logger import logger


router = APIRouter(prefix="/auth", tags=["auth"])


class SignupInitResponse(BaseModel):
    email: EmailStr
    token: str
    expires_in: int


class VerifySignupOTP(BaseModel):
    email: EmailStr
    otp: str = Field(..., min_length=6, max_length=6)
    token: str


@router.post("/register", response_model=SignupInitResponse, status_code=status.HTTP_201_CREATED)
async def register(
    user_in: UserCreate,
    db: Annotated[AsyncSession, Depends(get_db)]
):
    query = select(User).where(User.email == user_in.email)
    result = await db.execute(query)
    existing = result.scalar_one_or_none()
    if existing and existing.verified:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="A user with this email already exists.")
    if not existing:
        new_user = User(
            email=user_in.email,
            password_hash=get_password_hash(user_in.password),
            role=UserRole.USER,
            verified=False
        )
        db.add(new_user)
        await db.commit()
        await db.refresh(new_user)
    email = user_in.email
    otp = str(secrets.randbelow(10**6)).zfill(6)
    redis_client = redis.from_url(settings.REDIS_URL)
    otp_key = f"otp:signup:{email}"
    try:
        redis_client.setex(otp_key, 100, otp)
    except Exception as re:
        logger.error(f"Redis OTP store failed for {email}: {re}")
        from fastapi import HTTPException
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="OTP service temporarily unavailable. Please try again.")
    token = create_token({"sub": email, "purpose": "signup_otp"}, token_type=TokenType.ACCESS, expires_in=timedelta(seconds=100))
    try:
        template = jinja_env.get_template("otp_verification.html")
        html_content = template.render(
            email=email, 
            otp=otp, 
            expires_in=100,
            project_name="Online Event Booking System"
        )
    except Exception as e:
        logger.error(f"Template loading failed for signup OTP: {e}")
        html_content = f"<html><body><h2>Your OTP Code</h2><p style='font-size:24px;letter-spacing:4px'>{otp}</p><p>This code expires in 100 seconds.</p></body></html>"
    try:
        email_service = EmailService()
        await email_service.send_email(
            to_email=email,
            subject="Verify your email - OTP Code",
            html_content=html_content
        )
    except Exception as e:
        logger.error(f"Failed to send signup OTP email to {email}: {e}")
    return {"email": email, "token": token, "expires_in": 100}


@router.post("/login", response_model=Token)
async def login(
    db: Annotated[AsyncSession, Depends(get_db)],
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()]
):
    """
    Authenticate user and return access token.
    """
    auth_service = AuthService(db)
    
    # Authenticate user
    user = await auth_service.authenticate_user(form_data.username, form_data.password)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create access token
    return await auth_service.create_access_token_for_user(user)


@router.post("/verify-email")
async def verify_email(
    verify_in: UserVerify,
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Verify user email address.
    """
    auth_service = AuthService(db)
    return await auth_service.verify_email(verify_in)

@router.post("/verify-signup-otp")
async def verify_signup_otp(
    payload: VerifySignupOTP,
    db: Annotated[AsyncSession, Depends(get_db)]
):
    try:
        decoded = decode_token(payload.token, TokenType.ACCESS)
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")
    if decoded.get("purpose") != "signup_otp":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token purpose")
    token_email = decoded.get("sub")
    if token_email != payload.email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token does not match email")
    redis_client = redis.from_url(settings.REDIS_URL)
    otp_key = f"otp:signup:{payload.email}"
    stored = redis_client.get(otp_key)
    if not stored:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP expired or not found")
    if stored.decode("utf-8") != payload.otp:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OTP")
    redis_client.delete(otp_key)
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if not user.verified:
        user.verified = True
        await db.commit()
    try:
        from tasks.v1.email_tasks import send_welcome_email_task
        username = payload.email.split('@')[0].replace('.', ' ').title()
        send_welcome_email_task.delay(payload.email, username)
    except Exception as e:
        logger.error(f"Failed to queue welcome email for {payload.email}: {e}")
    return {"message": "Email verified successfully"}


@router.get("/me", response_model=UserOut)
async def get_me(current_user: Annotated[User, Depends(get_current_user)]):
    """
    Get current user profile.
    """
    return current_user


# Forgot Password with OTP endpoints

@router.post("/forgot-password")
async def forgot_password(
    request: ForgotPassword,
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Generate and send OTP for password reset.
    """
    auth_service = AuthService(db)
    return await auth_service.forgot_password(request)


@router.post("/verify-otp")
async def verify_otp(
    request: VerifyOTP,
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Verify OTP for password reset.
    """
    auth_service = AuthService(db)
    return await auth_service.verify_otp(request)


@router.post("/reset-password")
async def reset_password(
    request: ResetPassword,
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Reset password using verified OTP.
    """
    auth_service = AuthService(db)
    return await auth_service.reset_password(request)

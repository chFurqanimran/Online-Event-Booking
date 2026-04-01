from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from core.security import get_current_user
from db.deps import get_db
from services.v1.auth_service import AuthService
from schemas.v1 import (
    UserCreate, UserOut, Token, UserVerify, 
    ForgotPassword, VerifyOTP, ResetPassword
)
from models.v1 import User


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(
    user_in: UserCreate,
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Register a new user account.
    """
    auth_service = AuthService(db)
    return await auth_service.register_user(user_in)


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

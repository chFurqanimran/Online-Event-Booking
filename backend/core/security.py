import jwt
import hashlib
import bcrypt
from jwt.exceptions import ExpiredSignatureError, InvalidTokenError, PyJWTError
from datetime import datetime, timedelta, timezone
from typing import Optional, Annotated, Any
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from enums.v1 import TokenType, UserRole
from core.config import settings
from db.deps import get_db
from models.v1 import User

# OAuth2 scheme for token extraction
oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")

def get_password_hash(password: str) -> str:
    """
    Hash a plain text password.
    Pre-hashes with SHA256 to safely handle any length and avoid bcrypt's 72-byte limit.
    Uses bcrypt library directly to avoid passlib initialization bugs.
    """
    if not isinstance(password, str):
        raise ValueError("Password must be a string")
    
    # Create SHA256 hash of the password
    pw_hash = hashlib.sha256(password.encode("utf-8")).hexdigest()
    
    # bcrypt.hashpw expects bytes, returns bytes
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(pw_hash.encode("utf-8"), salt)
    
    return hashed_password.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify a plain text password against a hash.
    Pre-hashes the plain password with SHA256 before verification.
    """
    if not isinstance(plain_password, str):
        return False
        
    pw_hash = hashlib.sha256(plain_password.encode("utf-8")).hexdigest()
    
    # bcrypt.checkpw expects bytes for both arguments
    return bcrypt.checkpw(
        pw_hash.encode("utf-8"), 
        hashed_password.encode("utf-8")
    )

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create a new JWT access token using PyJWT."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire, "type": TokenType.ACCESS.value})
    
    # Use PyJWT's jwt.encode
    encoded_jwt = jwt.encode(
        to_encode, 
        settings.SECRET_KEY, 
        algorithm=settings.ALGORITHM
    )
    return encoded_jwt

async def get_current_user(
    db: Annotated[AsyncSession, Depends(get_db)],
    token: Annotated[str, Depends(oauth2_scheme)]
) -> User:
    """
    FastAPI dependency to get the current authenticated user.
    Uses PyJWT to decode and validate the token.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # Use PyJWT's jwt.decode
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=[settings.ALGORITHM]
        )
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        if payload.get("type") != TokenType.ACCESS.value:
            raise credentials_exception
    except (PyJWTError, ExpiredSignatureError, InvalidTokenError):
        raise credentials_exception
    
    query = select(User).where(User.email == email)
    result = await db.execute(query)
    user = result.scalar_one_or_none()
    
    if user is None:
        raise credentials_exception
    return user

async def get_current_admin(
    current_user: Annotated[User, Depends(get_current_user)]
) -> User:
    """FastAPI dependency to ensure the current user is an admin."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The user does not have enough privileges"
        )
    return current_user

def create_token(data: dict, token_type : TokenType, expires_in : Optional[timedelta] = None) -> str:
    """Generic token creation for various types (access, refresh, reset)."""
    to_encode = data.copy()
    if expires_in:
        expire = datetime.now(timezone.utc) + expires_in
    else:
        if token_type == TokenType.ACCESS:
            expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        elif token_type == TokenType.REFRESH:
            expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        elif token_type == TokenType.FORGET_PASSWORD:
            expire = datetime.now(timezone.utc) + timedelta(hours=settings.FORGET_PASSWORD_TOKEN_EXPIRE_HOURS)  
        else:
            raise ValueError("Invalid token type")
        
    to_encode.update(
        {
            "exp": expire,
            "type": token_type.value
        }
    )
    # Use PyJWT's jwt.encode
    encoded_jwt = jwt.encode(
        to_encode, 
        settings.SECRET_KEY, 
        algorithm=settings.ALGORITHM
    )
    
    return encoded_jwt

def decode_token(token: str, token_type : TokenType) -> dict:
    """Decode and validate a token of a specific type."""
    try:
        # Use PyJWT's jwt.decode
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=[settings.ALGORITHM]
        )
        
        # if token type does not match
        if payload.get("type") != token_type.value:
            raise InvalidTokenError("Invalid token type")

    except (PyJWTError, ExpiredSignatureError, InvalidTokenError):
        # We re-raise specific errors for the caller to handle if needed
        raise

    return payload

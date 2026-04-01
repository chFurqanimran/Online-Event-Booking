import uuid
from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, status, Request, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from core.security import get_current_user
from db.deps import get_db
from services.v1.booking_service import BookingService
from models.v1 import User
from schemas.v1 import BookingCreate, BookingOut, PaymentReceiptOut
from schemas.v1.booking_response import BookingResponse
from enums.v1 import UserRole
from core.limiter import limiter


router = APIRouter(prefix="/bookings", tags=["bookings"])


@router.post("/", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
@router.post("", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def create_booking(
    request: Request,
    booking_in: BookingCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Create new booking with proper response handling
    """
    booking_service = BookingService(db)
    
    # Optional: Get request body for debugging
    try:
        body = await request.json()
        request_body = body
    except Exception:
        request_body = None
    
    # Create booking
    booking_response = await booking_service.create_booking(booking_in, current_user, request_body)
    
    return booking_response


@router.get("", response_model=List[BookingOut])
@router.get("/", response_model=List[BookingOut])
async def list_user_bookings(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    skip: int = 0,
    limit: int = 10
):
    """
    List all bookings for the current user.
    """
    booking_service = BookingService(db)
    return await booking_service.list_user_bookings(current_user, skip, limit)


@router.get("/{booking_id}", response_model=BookingOut)
async def get_booking(
    booking_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Get a specific booking by ID with authorization check.
    """
    booking_service = BookingService(db)
    return await booking_service.get_booking(booking_id, current_user)


@limiter.limit("10/minute")
@router.put("/{booking_id}/receipt", response_model=PaymentReceiptOut)
async def upload_receipt(
    request: Request,
    booking_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    file: UploadFile = File(...)
):
    """
    Upload payment receipt for a booking
    """
    booking_service = BookingService(db)
    
    # Read file data
    file_data = await file.read()
    
    # Upload receipt
    receipt = await booking_service.upload_receipt(
        booking_id, 
        current_user, 
        file_data, 
        file.filename, 
        file.content_type
    )
    
    return receipt


@router.put("/{booking_id}/cancel", response_model=BookingOut)
async def cancel_booking(
    booking_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Cancel a booking and refund available seats.
    """
    booking_service = BookingService(db)
    
    # Cancel booking
    booking = await booking_service.cancel_booking(booking_id, current_user)
    
    # Broadcast seat availability update
    if booking.event:
        await booking_service.broadcast_seat_update(
            str(booking.event.id), 
            booking.event.available_seats
        )
    
    return booking

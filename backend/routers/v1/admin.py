from typing import Annotated, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from core.security import get_current_admin
from db.deps import get_db
from services.v1.admin_service import AdminService
from schemas.v1 import (
    BookingOut, 
    PaymentReceiptOut, 
    AdminStatistics, 
    EventCreate, 
    EventUpdate, 
    EventOut, 
    EventList
)
from schemas.v1.receipt import ReceiptVerifyIn
from enums.v1 import BookingStatus
from models.v1 import User


router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/statistics", response_model=AdminStatistics)
async def get_statistics(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)]
):
    """
    Get dashboard statistics for admin panel.
    """
    admin_service = AdminService(db)
    return await admin_service.get_statistics(current_admin)


# --- Event Management Endpoints ---

@router.post("/events", response_model=EventOut, status_code=status.HTTP_201_CREATED)
async def create_event(
    event_in: EventCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)]
):
    """
    Create a new event.
    """
    admin_service = AdminService(db)
    return await admin_service.create_event(event_in, current_admin)


@router.get("/events", response_model=EventList)
async def list_events(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    page: int = 1,
    limit: int = 20
):
    """
    List all events with pagination.
    """
    admin_service = AdminService(db)
    return await admin_service.list_events(page, limit)


@router.get("/events/{event_id}", response_model=EventOut)
async def get_event_details(
    event_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)]
):
    """
    Get specific event details.
    """
    admin_service = AdminService(db)
    return await admin_service.get_event_details(event_id)


@router.put("/events/{event_id}", response_model=EventOut)
async def update_event(
    event_id: UUID,
    event_update: EventUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)]
):
    """
    Update an event.
    """
    admin_service = AdminService(db)
    return await admin_service.update_event(event_id, event_update, current_admin)


@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)]
):
    """
    Delete an event.
    Note: In a production system, you might prefer soft delete if there are existing bookings.
    """
    admin_service = AdminService(db)
    return await admin_service.delete_event(event_id, current_admin)


# --- Booking and Receipt Verification ---

@router.get("/bookings", response_model=List[BookingOut])
@router.get("/bookings/", response_model=List[BookingOut])
async def list_all_bookings(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    status: Optional[BookingStatus] = None,
    skip: int = 0,
    limit: int = 100
):
    """
    List all bookings with optional status filter.
    """
    admin_service = AdminService(db)
    return await admin_service.list_all_bookings(status, skip, limit)


@router.get("/receipts/pending", response_model=List[BookingOut])
@router.get("/receipts/pending/", response_model=List[BookingOut])
async def list_pending_receipts(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    skip: int = 0,
    limit: int = 100
):
    """
    Get all bookings with pending (unverified) receipts for admin verification.
    """
    admin_service = AdminService(db)
    return await admin_service.list_pending_receipts(current_admin, skip, limit)


@router.get("/logs")
@router.get("/logs/")
async def list_admin_logs(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    skip: int = 0,
    limit: int = 100
):
    """
    List admin audit logs.
    """
    admin_service = AdminService(db)
    return await admin_service.list_admin_logs(skip, limit)


@router.put("/receipts/{receipt_id}/verify", response_model=PaymentReceiptOut)
async def verify_receipt(
    receipt_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    status: Optional[str] = None,
    payload: Optional[ReceiptVerifyIn] = None,
):
    """
    Verify or reject a payment receipt and update associated booking.
    Accepts status via query string or JSON body.
    """
    derived_status = (payload.status if payload and payload.status is not None else status)
    admin_service = AdminService(db)
    return await admin_service.verify_receipt(receipt_id, current_admin, derived_status)

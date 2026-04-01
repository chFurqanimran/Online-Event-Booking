from typing import Annotated, List, Optional
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from core.security import get_current_admin
from db.deps import get_db
from services.v1.event_service import EventService
from models.v1 import User
from schemas.v1 import EventCreate, EventUpdate, EventOut, EventDetail


router = APIRouter(tags=["events"])


@router.get("/events", response_model=List[EventOut])
async def list_events(
    db: Annotated[AsyncSession, Depends(get_db)],
    category: Optional[str] = None,
    search: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    """
    List events with optional filtering and search.
    """
    event_service = EventService(db)
    return await event_service.list_events(category, search, start_date, end_date, skip, limit)


@router.get("/events/{event_id}", response_model=EventDetail)
async def get_event(
    event_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Get a specific event by ID.
    """
    event_service = EventService(db)
    return await event_service.get_event(event_id)


@router.get("/events/{event_id}/availability")
async def get_event_availability(
    event_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Get available seats for a specific event.
    """
    event_service = EventService(db)
    return await event_service.get_event_availability(event_id)


# --- Admin Routes ---

@router.post("/admin/events", response_model=EventOut, status_code=201)
async def create_event(
    event_in: EventCreate,
    current_admin: Annotated[User, Depends(get_current_admin)],
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Create a new event (admin only).
    """
    event_service = EventService(db)
    return await event_service.create_event(event_in, current_admin)


@router.put("/admin/events/{event_id}", response_model=EventOut)
async def update_event(
    event_id: UUID,
    event_in: EventUpdate,
    current_admin: Annotated[User, Depends(get_current_admin)],
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Update an existing event (admin only).
    """
    event_service = EventService(db)
    return await event_service.update_event(event_id, event_in, current_admin)


@router.delete("/admin/events/{event_id}", status_code=204)
async def delete_event(
    event_id: UUID,
    current_admin: Annotated[User, Depends(get_current_admin)],
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """
    Delete an event (admin only).
    If event has bookings, cancels the event instead of deleting.
    """
    event_service = EventService(db)
    return await event_service.delete_event(event_id, current_admin)

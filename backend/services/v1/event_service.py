"""
Event Service Module
Contains all business logic for event operations including:
- Event listing with filters and search
- Event retrieval and availability checks
- Event creation, update, and deletion
- Admin event management
"""

from typing import List, Optional
from datetime import datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func

from models.v1 import Event, User, Booking
from schemas.v1 import EventCreate, EventUpdate, EventOut, EventDetail
from enums.v1 import EventStatus


class EventService:
    """Service class for all event business logic operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def list_events(
        self,
        category: Optional[str] = None,
        search: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        skip: int = 0,
        limit: int = 10
    ) -> List[EventOut]:
        """
        List events with optional filtering and search.
        """
        query = select(Event).where(Event.status != EventStatus.CANCELLED)

        if category:
            query = query.where(Event.category == category)

        if search:
            query = query.where(
                or_(
                    Event.name.ilike(f"%{search}%"),
                    Event.description.ilike(f"%{search}%"),
                    Event.venue.ilike(f"%{search}%")
                )
            )

        if start_date:
            query = query.where(Event.date >= start_date)

        if end_date:
            query = query.where(Event.date <= end_date)

        query = query.order_by(Event.date.asc()).offset(skip).limit(limit)

        result = await self.db.execute(query)
        return result.scalars().all()
    
    async def get_event(self, event_id: UUID) -> EventDetail:
        """
        Get a specific event by ID.
        """
        result = await self.db.execute(select(Event).where(Event.id == event_id))
        event = result.scalar_one_or_none()

        if not event:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Event not found")

        return event
    
    async def get_event_availability(self, event_id: UUID) -> dict:
        """
        Get available seats for a specific event.
        """
        result = await self.db.execute(
            select(Event.available_seats).where(Event.id == event_id)
        )
        available_seats = result.scalar_one_or_none()

        if available_seats is None:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Event not found")

        return {"event_id": str(event_id), "available_seats": available_seats}
    
    async def create_event(self, event_in: EventCreate, current_admin: User) -> EventOut:
        """
        Create a new event (admin only).
        """
        new_event = Event(
            **event_in.model_dump(),
            available_seats=event_in.total_seats,
            created_by=current_admin.id
        )

        self.db.add(new_event)
        await self.db.commit()
        await self.db.refresh(new_event)

        return new_event
    
    async def update_event(self, event_id: UUID, event_in: EventUpdate, current_admin: User) -> EventOut:
        """
        Update an existing event (admin only).
        """
        result = await self.db.execute(select(Event).where(Event.id == event_id))
        event = result.scalar_one_or_none()

        if not event:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Event not found")

        update_data = event_in.model_dump(exclude_unset=True)

        if "total_seats" in update_data:
            diff = update_data["total_seats"] - event.total_seats

            if event.available_seats + diff < 0:
                from fastapi import HTTPException
                raise HTTPException(
                    status_code=400,
                    detail="New total seats would result in negative available seats"
                )

            update_data["available_seats"] = event.available_seats + diff

        for key, value in update_data.items():
            setattr(event, key, value)

        await self.db.commit()
        await self.db.refresh(event)

        return event
    
    async def delete_event(self, event_id: UUID, current_admin: User) -> None:
        """
        Delete an event (admin only).
        If event has bookings, cancels the event instead of deleting.
        """
        result = await self.db.execute(select(Event).where(Event.id == event_id))
        event = result.scalar_one_or_none()

        if not event:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Event not found")

        # Check if event has bookings
        booking_result = await self.db.execute(
            select(func.count(Booking.id)).where(Booking.event_id == event_id)
        )
        booking_count = booking_result.scalar_one()

        if booking_count > 0:
            # Cancel event instead of deleting if it has bookings
            event.status = EventStatus.CANCELLED
            await self.db.commit()
            return

        # Delete event if no bookings
        await self.db.delete(event)
        await self.db.commit()
        return None

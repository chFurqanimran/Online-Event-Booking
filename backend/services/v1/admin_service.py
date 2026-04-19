"""
Admin Service Module
Contains all business logic for admin operations including:
- Statistics calculation
- Event CRUD operations  
- Receipt verification
- Booking management
- Audit logging
"""

from typing import List, Optional
from decimal import Decimal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, update
from sqlalchemy.orm import selectinload

from models.v1 import Event, Booking, User, PaymentReceipt, BookingLog, Ticket
from schemas.v1 import (
    BookingOut, 
    PaymentReceiptOut, 
    AdminStatistics, 
    EventCreate, 
    EventUpdate, 
    EventOut, 
    EventList
)
from enums.v1 import BookingStatus, UserRole, EventStatus, TicketStatus
from core.logger import logger


class AdminService:
    """Service class for all admin business logic operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def get_statistics(self, current_admin: User) -> AdminStatistics:
        """
        Get dashboard statistics for admin panel.
        """
        # Total Users
        total_users_q = select(func.count(User.id))
        total_users = (await self.db.execute(total_users_q)).scalar_one()
        
        # Total Events
        total_events_q = select(func.count(Event.id))
        total_events = (await self.db.execute(total_events_q)).scalar_one()
        
        # Total Bookings
        total_bookings_q = select(func.count(Booking.id))
        total_bookings = (await self.db.execute(total_bookings_q)).scalar_one()
        
        # Total Revenue (Confirmed Bookings)
        total_revenue_q = select(func.sum(Booking.total_price)).where(Booking.status == BookingStatus.CONFIRMED)
        total_revenue = (await self.db.execute(total_revenue_q)).scalar_one() or Decimal(0)

        # Pending Receipts (Unverified)
        pending_receipts_q = select(func.count(PaymentReceipt.id)).where(PaymentReceipt.verified == False)
        pending_receipts = (await self.db.execute(pending_receipts_q)).scalar_one()

        # Upcoming Events
        upcoming_events_q = (
            select(Event)
            .where(Event.status == EventStatus.UPCOMING)
            .order_by(Event.date)
            .limit(5)
        )
        upcoming_events = (await self.db.execute(upcoming_events_q)).scalars().all()
        
        return {
            "total_users": total_users,
            "total_events": total_events,
            "total_bookings": total_bookings,
            "total_revenue": total_revenue,
            "pending_receipts": pending_receipts,
            "upcoming_events": upcoming_events
        }
    
    async def create_event(self, event_in: EventCreate, current_admin: User) -> Event:
        """
        Create a new event.
        """
        new_event = Event(
            **event_in.model_dump(),
            available_seats=event_in.total_seats,
            created_by=current_admin.id
        )
        self.db.add(new_event)
        await self.db.commit()
        await self.db.refresh(new_event)
        logger.info(f"Admin {current_admin.email} created event: {new_event.id}")
        return new_event
    
    async def list_events(self, page: int = 1, limit: int = 20) -> EventList:
        """
        List all events with pagination.
        """
        skip = (page - 1) * limit
        
        # Total count for pagination
        count_q = select(func.count(Event.id))
        total_count = (await self.db.execute(count_q)).scalar_one()
        
        # Events query
        query = select(Event).order_by(desc(Event.created_at)).offset(skip).limit(limit)
        result = await self.db.execute(query)
        events = result.scalars().all()
        
        return {
            "events": events,
            "total_count": total_count,
            "page": page,
            "limit": limit
        }
    
    async def get_event_details(self, event_id: UUID) -> Optional[Event]:
        """
        Get specific event details.
        """
        query = select(Event).where(Event.id == event_id)
        result = await self.db.execute(query)
        event = result.scalar_one_or_none()
        
        if not event:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Event not found")
        return event
    
    async def update_event(self, event_id: UUID, event_update: EventUpdate, current_admin: User) -> Event:
        """
        Update an event.
        """
        query = select(Event).where(Event.id == event_id).with_for_update()
        result = await self.db.execute(query)
        event = result.scalar_one_or_none()
        
        if not event:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Event not found")
        
        update_data = event_update.model_dump(exclude_unset=True)
        
        # Handle seat adjustments if total_seats changes
        if "total_seats" in update_data:
            diff = update_data["total_seats"] - event.total_seats
            event.available_seats += diff
            if event.available_seats < 0:
                from fastapi import HTTPException
                raise HTTPException(status_code=400, detail="New total seats cannot be less than already booked seats")

        for field, value in update_data.items():
            setattr(event, field, value)
            
        await self.db.commit()
        await self.db.refresh(event)
        logger.info(f"Admin {current_admin.email} updated event: {event_id}")
        return event
    
    async def delete_event(self, event_id: UUID, current_admin: User) -> None:
        """
        Delete an event.
        Note: In a production system, you might prefer soft delete if there are existing bookings.
        """
        query = select(Event).where(Event.id == event_id)
        result = await self.db.execute(query)
        event = result.scalar_one_or_none()
        
        if not event:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Event not found")
            
        # Check if there are confirmed bookings before deleting
        bookings_q = select(func.count(Booking.id)).where(
            Booking.event_id == event_id, 
            Booking.status == BookingStatus.CONFIRMED
        )
        confirmed_count = (await self.db.execute(bookings_q)).scalar_one()
        
        if confirmed_count > 0:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Cannot delete event with confirmed bookings")
            
        await self.db.delete(event)
        await self.db.commit()
        logger.warning(f"Admin {current_admin.email} deleted event: {event_id}")
        return None
    
    async def list_all_bookings(
        self, 
        status: Optional[BookingStatus] = None, 
        skip: int = 0, 
        limit: int = 100
    ) -> List[BookingOut]:
        """
        List all bookings with optional status filter.
        """
        query = (
            select(Booking)
            .options(
                selectinload(Booking.event),
                selectinload(Booking.user),
                selectinload(Booking.tickets),
                selectinload(Booking.receipt)
            )
            .order_by(desc(Booking.booking_date))
            .offset(skip).limit(limit)
        )
        
        if status:
            query = query.where(Booking.status == status)
            
        result = await self.db.execute(query)
        return result.scalars().all()
    
    async def list_pending_receipts(
        self, 
        current_admin: User,
        skip: int = 0, 
        limit: int = 100
    ) -> List[BookingOut]:
        """
        Get all bookings with pending (unverified) receipts for admin verification.
        """
        query = (
            select(Booking)
            .join(PaymentReceipt, Booking.id == PaymentReceipt.booking_id)
            .where(PaymentReceipt.verified == False)
            .options(
                selectinload(Booking.event),
                selectinload(Booking.user),
                selectinload(Booking.tickets),
                selectinload(Booking.receipt)
            )
            .order_by(desc(Booking.booking_date))
            .offset(skip).limit(limit)
        )
        
        result = await self.db.execute(query)
        bookings = result.scalars().all()
        
        logger.info(f"Admin {current_admin.email} fetched {len(bookings)} pending receipts")
        return bookings
    
    async def list_admin_logs(
        self, 
        skip: int = 0, 
        limit: int = 100
    ) -> List[BookingLog]:
        """
        List admin audit logs.
        """
        query = select(BookingLog).order_by(desc(BookingLog.timestamp)).offset(skip).limit(limit)
        result = await self.db.execute(query)
        return result.scalars().all()
    
    async def verify_receipt(
        self, 
        receipt_id: UUID, 
        current_admin: User,
        status: Optional[str] = None
    ) -> PaymentReceiptOut:
        """
        Verify or reject a payment receipt and update associated booking.
        Status parameter allows for both verification and rejection.
        """
        try:
            # Load receipt with booking relationship, using row-level lock
            query = (
                select(PaymentReceipt)
                .where(PaymentReceipt.id == receipt_id)
                .options(
                    selectinload(PaymentReceipt.booking)
                        .selectinload(Booking.event),
                    selectinload(PaymentReceipt.booking)
                        .selectinload(Booking.tickets)
                )
                .with_for_update()
            )
            result = await self.db.execute(query)
            receipt = result.scalar_one_or_none()
            
            if not receipt:
                from fastapi import HTTPException
                raise HTTPException(status_code=404, detail="Receipt not found")
                
            if receipt.verified:
                logger.info(f"Receipt already verified: receipt_id={receipt_id}")
                return receipt
                
            # Validate booking exists
            if not receipt.booking:
                from fastapi import HTTPException
                raise HTTPException(status_code=400, detail="Booking not linked to receipt")
                
            booking = receipt.booking
            old_status = booking.status
            
            # Normalize and strictly detect rejection intent
            decision_text = (status or "").strip().lower()
            rejection_keywords = ("reject", "cancel", "deny", "decline", "rejected", "cancelled")
            is_rejection = any(k in decision_text for k in rejection_keywords)
            is_approval = not is_rejection

            # Update receipt and booking based on decision
            if is_rejection:
                logger.warning("🔥 REJECT BUTTON CLICKED - Executing REJECTION PATH "
                               f"(receipt_id={receipt_id}, booking_id={booking.id})")
                # Reject the receipt and cancel the booking
                receipt.verified = True  # Mark as processed
                booking.status = BookingStatus.CANCELLED
                
                # Release seats back to the event
                if booking.event:
                    booking.event.available_seats += booking.num_tickets
                
                # Cancel all associated tickets
                await self.db.execute(
                    update(Ticket)
                    .where(Ticket.booking_id == booking.id)
                    .values(status=TicketStatus.CANCELLED)
                )
                
                # Create audit log
                log = BookingLog(
                    booking_id=booking.id, 
                    user_id=current_admin.id, 
                    action="receipt_rejected",
                    old_status=old_status.value if old_status else None,
                    new_status=BookingStatus.CANCELLED.value
                )
                
                logger.info(f"Receipt rejected: receipt_id={receipt_id}, booking_id={booking.id}")
                
                # Send rejection email only (no confirmation, no PDF)
                try:
                    from services.email_service_production import EmailService, jinja_env
                    email_service = EmailService()
                    template = jinja_env.get_template("booking_rejected.html")
                    html_content = template.render(
                        booking_id=str(booking.id),
                        event_name=booking.event.name if booking.event else "Event",
                        event_date=booking.event.date if booking.event else "",
                        event_venue=booking.event.venue if booking.event else "",
                        num_tickets=booking.num_tickets,
                        total_price=booking.total_price,
                        user_email=booking.user.email if booking.user else ""
                    )
                    await email_service.send_email(
                        to_email=booking.user.email,
                        subject=f"Booking Rejected - {booking.event.name} ❌" if booking.event else "Booking Rejected ❌",
                        html_content=html_content
                    )
                    logger.info(f"Rejection email dispatched for booking {booking.id}")
                except Exception as email_err:
                    logger.error(f"Failed to send rejection email for booking {booking.id}: {email_err}")
                
            else:
                logger.info("🟢 APPROVE BUTTON CLICKED - Executing APPROVAL PATH "
                            f"(receipt_id={receipt_id}, booking_id={booking.id})")
                # Default: verify the receipt and confirm booking (from RESERVED to CONFIRMED)
                receipt.verified = True
                old_booking_status = booking.status
                booking.status = BookingStatus.CONFIRMED
                
                # Create audit log
                log = BookingLog(
                    booking_id=booking.id, 
                    user_id=current_admin.id, 
                    action="receipt_verified",
                    old_status=old_booking_status.value if old_booking_status else None,
                    new_status=BookingStatus.CONFIRMED.value,
                    details={
                        "receipt_id": str(receipt_id),
                        "previous_status": old_booking_status.value if old_booking_status else None,
                        "original_status": status
                    }
                )
                
                logger.info(f"Receipt verified: receipt_id={receipt_id}, booking_id={booking.id}, status: {old_booking_status} -> CONFIRMED")
                
                # Trigger Celery tasks for verification only
                try:
                    from tasks.v1.email_tasks_sync import send_confirmation_email_task
                    send_confirmation_email_task.delay(str(booking.id))
                    # Keep existing PDF task if it exists
                    try:
                        from tasks.v1.tasks import generate_and_send_pdf_ticket
                        generate_and_send_pdf_ticket.delay(str(booking.id))
                    except ImportError:
                        logger.info("PDF ticket generation task not available, skipping")
                    logger.info(f"Celery confirmation email task queued for booking: {booking.id}")
                except Exception as celery_error:
                    # Log celery error but don't fail the request
                    logger.error(f"Failed to queue celery tasks for booking {booking.id}: {celery_error}")
            
            self.db.add(log)
            
            # Commit transaction
            await self.db.commit()
            
            # Refresh to get latest state
            await self.db.refresh(receipt)
            
            return receipt
            
        except Exception as e:
            # Log detailed error for debugging
            logger.error(f"Failed to process receipt {receipt_id}: {str(e)}", exc_info=True)
            await self.db.rollback()
            from fastapi import HTTPException
            raise HTTPException(status_code=500, detail=f"Failed to process receipt: {str(e)}")

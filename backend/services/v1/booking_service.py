"""
Booking Service Module
Contains all business logic for booking operations including:
- Booking creation with seat reservation
- Receipt upload and file management
- Booking cancellation and seat refund
- Booking retrieval and listing
"""

import uuid
import os
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from typing import List
from io import BytesIO

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from minio import Minio
from uuid import UUID

from models.v1 import User, Event, Booking, Ticket, PaymentReceipt, BookingLog
from enums.v1 import BookingStatus, TicketStatus, EventStatus, UserRole
from schemas.v1 import BookingCreate, BookingOut, PaymentReceiptOut
from schemas.v1.booking_response import BookingResponse, TicketResponse, EventResponse
from core.logger import logger
from core.config import settings


class BookingService:
    """Service class for all booking business logic operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
        # Initialize Minio client
        self.minio_client = Minio(
            settings.MINIO_ENDPOINT,
            access_key=settings.MINIO_ACCESS_KEY,
            secret_key=settings.MINIO_SECRET_KEY,
            secure=False
        )
        self.bucket_name = "receipts"
        
        # Ensure bucket exists
        try:
            if not self.minio_client.bucket_exists(self.bucket_name):
                self.minio_client.make_bucket(self.bucket_name)
        except Exception as e:
            logger.error(f"Error checking/creating Minio bucket: {e}")
    
    async def create_booking(self, booking_in: BookingCreate, current_user: User, request_body: dict = None) -> BookingResponse:
        """
        Create new booking with proper seat reservation and ticket generation.
        """
        try:
            logger.info(f"=== BOOKING CREATION STARTED for user {current_user.id} ===")
            
            logger.info(f"Request body: {request_body}")
            logger.info(f"Event: {booking_in.event_id} | Tickets: {booking_in.num_tickets}")

            # Validate UUID
            try:
                event_uuid = UUID(str(booking_in.event_id))
            except ValueError:
                from fastapi import HTTPException
                raise HTTPException(status_code=400, detail="Invalid event ID format")

            # Lock event and do all operations in one transaction
            result = await self.db.execute(
                select(Event)
                .where(Event.id == event_uuid)
                .with_for_update()
            )
            event = result.scalar_one_or_none()

            if not event:
                logger.error(f"Event not found with ID: {event_uuid}")
                from fastapi import HTTPException
                raise HTTPException(status_code=404, detail="Event not found")

            if event.status not in [EventStatus.UPCOMING, EventStatus.LIVE]:
                logger.error(f"Event not available for booking. Current status: {event.status}")
                from fastapi import HTTPException
                raise HTTPException(
                    status_code=400,
                    detail="Event is not available for booking"
                )

            if event.available_seats < booking_in.num_tickets:
                logger.error(f"Not enough seats. Available: {event.available_seats}, Requested: {booking_in.num_tickets}")
                from fastapi import HTTPException
                raise HTTPException(
                    status_code=400,
                    detail=f"Not enough available seats. Only {event.available_seats} remaining."
                )

            # Reserve seats
            old_seats = event.available_seats
            event.available_seats -= booking_in.num_tickets
            total_price = event.price * booking_in.num_tickets
            
            logger.info(f"🪑 Seat reservation: {old_seats} -> {event.available_seats} (-{booking_in.num_tickets})")

            # Create Booking with RESERVED status and 1-minute expiry
            try:
                booking = Booking(
                    user_id=current_user.id,
                    event_id=event.id,
                    num_tickets=booking_in.num_tickets,
                    total_price=total_price,
                    status=BookingStatus.RESERVED,
                    reserved_until=datetime.now(ZoneInfo("Asia/Karachi")) + timedelta(minutes=2)
                )
                self.db.add(booking)
                await self.db.flush()   # Generate booking.id for tickets
                logger.info(f"📅 Booking created: ID={booking.id}, Status={booking.status}, Reserved Until={booking.reserved_until}")
            except Exception as e:
                # Rollback seat reservation if booking creation fails
                logger.error(f"❌ Booking creation failed: {str(e)}")
                event.available_seats += booking_in.num_tickets
                logger.info(f"🔄 Seats rolled back: {event.available_seats} -> {old_seats}")
                raise

            # Create Tickets
            tickets = []
            try:
                for i in range(booking_in.num_tickets):
                    row = chr(65 + (i // 10))
                    seat_num = (i % 10) + 1
                    seat_label = f"{row}{seat_num}"

                    ticket = Ticket(
                        booking_id=booking.id,
                        event_id=event.id,
                        seat_number=seat_label,
                        ticket_code=uuid.uuid4().hex[:12].upper(),
                        status=TicketStatus.VALID
                    )
                    self.db.add(ticket)
                    tickets.append(ticket)
                
                logger.info(f"🎟️ Created {len(tickets)} tickets for booking {booking.id}")
            except Exception as e:
                # Rollback everything if ticket creation fails
                logger.error(f"❌ Ticket creation failed: {str(e)}")
                event.available_seats += booking_in.num_tickets
                logger.info(f"🔄 Seats rolled back due to ticket error: {event.available_seats} -> {old_seats}")
                raise

            # Create Booking Log
            log = BookingLog(
                booking_id=booking.id,
                user_id=current_user.id,
                action="created",
                new_status=BookingStatus.RESERVED.value,
                details={
                    "event_id": str(event.id),
                    "num_tickets": booking_in.num_tickets,
                    "total_price": float(total_price),
                    "reserved_until": booking.reserved_until.isoformat() if booking.reserved_until else None
                }
            )
            self.db.add(log)

            # === COMMIT ===
            await self.db.commit()
            logger.info(f"Booking committed successfully - ID: {booking.id}")

            # WebSocket broadcast
            try:
                await self.broadcast_seat_update(str(event.id), event.available_seats)
            except Exception as ws_err:
                logger.warning(f"WebSocket broadcast failed: {ws_err}")

            # Fetch complete booking with eager loading
            result = await self.db.execute(
                select(Booking)
                .where(Booking.id == booking.id)
                .options(
                    selectinload(Booking.event),
                    selectinload(Booking.tickets),
                )
            )
            final_booking = result.scalar_one()

            logger.info(f"=== BOOKING CREATION COMPLETED SUCCESSFULLY ===")
            
            # Convert to proper response model to avoid lazy loading issues
            response_data = BookingResponse(
                id=str(final_booking.id),
                user_id=str(final_booking.user_id),
                event_id=str(final_booking.event_id),
                num_tickets=final_booking.num_tickets,
                total_price=float(final_booking.total_price),
                status=final_booking.status,
                created_at=final_booking.booking_date,  # Use booking_date field
                tickets=[
                    TicketResponse(
                        id=str(ticket.id),  # Explicitly convert UUID to string
                        seat_number=ticket.seat_number,
                        ticket_code=ticket.ticket_code,
                        status=ticket.status
                    ) for ticket in final_booking.tickets
                ]
            )
            
            return response_data

        except Exception as e:
            await self.db.rollback()
            logger.error("=== BOOKING CREATION FAILED ===", exc_info=True)
            logger.error(f"Error Type: {type(e).__name__} | Message: {str(e)}")
            from fastapi import HTTPException
            raise HTTPException(
                status_code=500,
                detail=f"Failed to create booking: {str(e)}. Please try again or contact support."
            )
    
    async def list_user_bookings(self, current_user: User, skip: int = 0, limit: int = 10) -> List[BookingOut]:
        """
        List all bookings for the current user.
        """
        query = (
            select(Booking)
            .where(Booking.user_id == current_user.id)
            .options(
                selectinload(Booking.event),
                selectinload(Booking.tickets),
                selectinload(Booking.receipt)
            )
            .offset(skip)
            .limit(limit)
            .order_by(Booking.booking_date.desc())
        )
        result = await self.db.execute(query)
        return result.scalars().all()
    
    async def get_booking(self, booking_id: UUID, current_user: User) -> BookingOut:
        """
        Get a specific booking by ID with authorization check.
        """
        query = (
            select(Booking)
            .where(Booking.id == booking_id)
            .options(
                selectinload(Booking.event),
                selectinload(Booking.tickets),
                selectinload(Booking.receipt)
            )
        )
        result = await self.db.execute(query)
        booking = result.scalar_one_or_none()

        if not booking:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Booking not found")

        if booking.user_id != current_user.id and current_user.role != UserRole.ADMIN:
            from fastapi import HTTPException
            raise HTTPException(status_code=403, detail="Not authorized")

        return booking
    
    async def upload_receipt(self, booking_id: UUID, current_user: User, file_data: bytes, filename: str, content_type: str) -> PaymentReceiptOut:
        """
        Upload payment receipt for a booking to Minio storage.
        """
        # Validate booking exists and belongs to user
        result = await self.db.execute(select(Booking).where(Booking.id == booking_id))
        booking = result.scalar_one_or_none()

        if not booking or booking.user_id != current_user.id:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Booking not found")

        # Validate booking status - only allow receipt upload for RESERVED bookings
        if booking.status != BookingStatus.RESERVED:
            from fastapi import HTTPException
            if booking.status == BookingStatus.EXPIRED:
                raise HTTPException(status_code=400, detail="This booking has expired. Seats have been released.")
            elif booking.status == BookingStatus.CANCELLED:
                raise HTTPException(status_code=400, detail="This booking has been cancelled.")
            elif booking.status == BookingStatus.CONFIRMED:
                raise HTTPException(status_code=400, detail="This booking has already been confirmed.")
            else:
                raise HTTPException(status_code=400, detail="This booking is no longer valid for payment receipt upload.")

        # Validate file type and size
        if content_type not in ["application/pdf", "image/jpeg", "image/png"]:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Invalid file type")

        if len(file_data) > 5 * 1024 * 1024:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="File too large (max 5MB)")

        file_ext = os.path.splitext(filename)[1].lower()
        file_name = f"receipt_{booking_id}_{uuid.uuid4().hex}{file_ext}"

        try:
            # Upload to Minio
            self.minio_client.put_object(
                self.bucket_name, file_name, BytesIO(file_data), len(file_data), content_type=content_type
            )
            file_url = self.minio_client.get_presigned_url("GET", self.bucket_name, file_name, expires=timedelta(days=7))

            # Create receipt record
            receipt = PaymentReceipt(
                booking_id=booking.id,
                file_name=file_name,
                file_url=file_url,
                file_size=len(file_data),
                verified=False
            )
            self.db.add(receipt)
            booking.payment_receipt_url = file_url

            # Create audit log
            log = BookingLog(
                booking_id=booking.id,
                user_id=current_user.id,
                action="receipt_uploaded",
                details={"file_name": file_name}
            )
            self.db.add(log)

            await self.db.commit()
            await self.db.refresh(receipt)
            return receipt

        except Exception as e:
            logger.error(f"Receipt upload failed: {e}")
            await self.db.rollback()
            from fastapi import HTTPException
            raise HTTPException(status_code=500, detail="Error uploading receipt")
    
    async def cancel_booking(self, booking_id: UUID, current_user: User) -> BookingOut:
        """
        Cancel a booking and refund available seats.
        """
        try:
            # Load booking with event relationship, using row-level lock
            result = await self.db.execute(
                select(Booking)
                .where(Booking.id == booking_id)
                .options(selectinload(Booking.event))
                .with_for_update()
            )
            booking = result.scalar_one_or_none()

            if not booking or booking.user_id != current_user.id:
                from fastapi import HTTPException
                raise HTTPException(status_code=404, detail="Booking not found")

            if booking.status == BookingStatus.CANCELLED:
                await self.db.refresh(booking)
                return booking

            event = booking.event
            old_status = booking.status
            
            # Update booking and event seats
            booking.status = BookingStatus.CANCELLED
            event.available_seats += booking.num_tickets

            # Update associated tickets
            await self.db.execute(
                update(Ticket)
                .where(Ticket.booking_id == booking.id)
                .values(status=TicketStatus.CANCELLED)
            )

            # Create audit log
            log = BookingLog(
                booking_id=booking.id,
                user_id=current_user.id,
                action="cancelled",
                old_status=old_status.value,
                new_status=BookingStatus.CANCELLED.value
            )
            self.db.add(log)

            # Commit transaction
            await self.db.commit()

            # Refresh to get latest state
            await self.db.refresh(booking)
            return booking
            
        except Exception as e:
            # Log detailed error for debugging
            logger.error(f"Failed to cancel booking {booking_id}: {str(e)}", exc_info=True)
            await self.db.rollback()
            from fastapi import HTTPException
            raise HTTPException(status_code=500, detail=f"Failed to cancel booking: {str(e)}")
    
    async def broadcast_seat_update(self, event_id: str, available_seats: int):
        """
        Broadcast seat availability update via WebSocket.
        This should be called after successful booking or cancellation.
        """
        try:
            from services.v1.websocket_service import get_websocket_service
            websocket_service = get_websocket_service()
            await websocket_service.broadcast_to_event(event_id, {
                "event_id": event_id,
                "available_seats": available_seats
            })
        except Exception as ws_err:
            logger.warning(f"WebSocket broadcast failed: {ws_err}")

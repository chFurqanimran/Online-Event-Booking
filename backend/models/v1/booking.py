from datetime import datetime
from typing import List, Optional
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import Integer, DateTime, ForeignKey, Numeric, Enum, String, func
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db.base import Base
from enums.v1 import BookingStatus


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4, index=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), nullable=False)
    event_id: Mapped[UUID] = mapped_column(ForeignKey("events.id"), nullable=False)
    num_tickets: Mapped[int] = mapped_column(Integer, nullable=False)
    total_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    status: Mapped[BookingStatus] = mapped_column(Enum(BookingStatus), default=BookingStatus.PENDING, nullable=False)
    reserved_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    booking_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    payment_receipt_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="bookings")
    event: Mapped["Event"] = relationship("Event", back_populates="bookings")
    tickets: Mapped[List["Ticket"]] = relationship("Ticket", back_populates="booking", cascade="all, delete-orphan")
    receipt: Mapped[Optional["PaymentReceipt"]] = relationship("PaymentReceipt", back_populates="booking", uselist=False)
    logs: Mapped[List["BookingLog"]] = relationship("BookingLog", back_populates="booking")

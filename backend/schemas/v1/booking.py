from datetime import datetime
from typing import Optional, List
from decimal import Decimal
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict

from enums.v1 import BookingStatus
from .event import EventOut
from .ticket import TicketOut
from .receipt import PaymentReceiptOut


class BookingBase(BaseModel):
    event_id: UUID
    num_tickets: int = Field(..., gt=0)


class BookingCreate(BookingBase):
    pass


class BookingUpdate(BaseModel):
    status: Optional[BookingStatus] = None


class BookingOut(BaseModel):
    id: UUID
    user_id: UUID
    event_id: UUID
    num_tickets: int
    total_price: Decimal
    status: BookingStatus
    booking_date: datetime
    payment_receipt_url: Optional[str] = None
    
    event: EventOut
    tickets: List[TicketOut]
    receipt: Optional[PaymentReceiptOut] = None

    model_config = ConfigDict(from_attributes=True)


class BookingList(BaseModel):
    id: UUID
    user_id: UUID
    event_id: UUID
    num_tickets: int
    total_price: Decimal
    status: BookingStatus
    booking_date: datetime
    payment_receipt_url: Optional[str] = None
    
    event: EventOut

    model_config = ConfigDict(from_attributes=True)


class BookingWithRelations(BookingOut):
    pass

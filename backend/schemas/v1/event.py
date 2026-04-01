from datetime import datetime
from typing import Optional, List
from decimal import Decimal
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict

from enums.v1 import EventStatus


class EventBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    date: datetime
    venue: str = Field(..., min_length=1, max_length=255)
    total_seats: int = Field(..., gt=0)
    price: Decimal = Field(..., ge=0)
    category: str = Field(..., min_length=1, max_length=100)


class EventCreate(EventBase):
    status: EventStatus = EventStatus.DRAFT


class EventUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    date: Optional[datetime] = None
    venue: Optional[str] = Field(None, min_length=1, max_length=255)
    total_seats: Optional[int] = Field(None, gt=0)
    price: Optional[Decimal] = Field(None, ge=0)
    category: Optional[str] = Field(None, min_length=1, max_length=100)
    status: Optional[EventStatus] = None


class EventOut(EventBase):
    id: UUID
    available_seats: int
    status: EventStatus
    created_by: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EventDetail(EventOut):
    # Potential extra stats could go here
    pass


class EventList(BaseModel):
    events: List[EventOut]
    total_count: int
    page: int
    limit: int

    model_config = ConfigDict(from_attributes=True)

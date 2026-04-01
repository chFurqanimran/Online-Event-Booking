from datetime import datetime
from typing import List, Optional
from decimal import Decimal
from uuid import UUID
from pydantic import BaseModel, ConfigDict
from .event import EventOut


class AdminStatistics(BaseModel):
    total_users: int
    total_events: int
    total_bookings: int
    total_revenue: Decimal
    pending_receipts: int
    upcoming_events: List[EventOut]

    model_config = ConfigDict(from_attributes=True)

from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict

from enums.v1 import TicketStatus


class TicketOut(BaseModel):
    id: UUID
    booking_id: UUID
    event_id: UUID
    seat_number: str
    ticket_code: str
    status: TicketStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

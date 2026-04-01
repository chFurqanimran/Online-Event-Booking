from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import List, Optional

class TicketResponse(BaseModel):
    id: str  # Changed from int to str to handle UUID
    seat_number: str
    ticket_code: str
    status: str

class EventResponse(BaseModel):
    id: str
    name: str
    status: str
    available_seats: int
    price: float

class BookingResponse(BaseModel):
    id: str
    user_id: str
    event_id: str
    num_tickets: int
    total_price: float
    status: str
    created_at: datetime
    tickets: List[TicketResponse] = Field(default_factory=list)
    # Optional: Only include if explicitly needed
    receipt: Optional[dict] = None

    model_config = ConfigDict(from_attributes=True)

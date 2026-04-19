from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict
from typing import Optional


class ReceiptVerifyIn(BaseModel):
    status: Optional[str] = None


class PaymentReceiptOut(BaseModel):
    id: UUID
    booking_id: UUID
    file_name: str
    file_url: str
    file_size: int
    uploaded_at: datetime
    verified: bool

    model_config = ConfigDict(from_attributes=True)

from enum import Enum


class TicketStatus(str, Enum):
    VALID = "valid"
    USED = "used"
    EXPIRED = "expired"
    CANCELLED = "cancelled"

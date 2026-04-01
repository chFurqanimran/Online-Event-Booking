from .auth import router as auth_router
from .events import router as events_router
from .bookings import router as bookings_router
from .admin import router as admin_router
from .websocket import router as ws_router

__all__ = [
    "auth_router",
    "events_router",
    "bookings_router",
    "admin_router",
    "ws_router"
]

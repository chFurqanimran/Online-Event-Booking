from fastapi import APIRouter, WebSocket

from services.v1.websocket_service import WebSocketService


router = APIRouter(prefix="/ws", tags=["websocket"])

# Create global WebSocket service instance
websocket_service = WebSocketService()


@router.websocket("/events/{event_id}")
async def event_availability_ws(websocket: WebSocket, event_id: int):
    """
    WebSocket endpoint for real-time event availability updates.
    Clients connect to receive updates when seats are booked or cancelled.
    """
    await websocket_service.handle_websocket_connection(websocket, event_id)


# Export the websocket service for use in other modules
# This allows other services to broadcast updates
def get_websocket_service() -> WebSocketService:
    """
    Get the global WebSocket service instance for broadcasting.
    """
    return websocket_service


# Create a manager alias for backward compatibility
# This maintains the existing interface used in other parts of the codebase
manager = websocket_service

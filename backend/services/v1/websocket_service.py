"""
WebSocket Service Module
Contains all business logic for WebSocket operations including:
- Connection management for real-time event updates
- Message broadcasting to connected clients
- Event-specific connection handling
- Error handling and cleanup
"""

from typing import Dict, Set
from fastapi import WebSocket, WebSocketDisconnect


class WebSocketService:
    """Service class for all WebSocket business logic operations."""
    
    def __init__(self):
        # Initialize connection manager
        self.active_connections: Dict[int, Set[WebSocket]] = {}
    
    async def connect_websocket(self, websocket: WebSocket, event_id: int):
        """
        Accept and register a WebSocket connection for a specific event.
        """
        await websocket.accept()
        if event_id not in self.active_connections:
            self.active_connections[event_id] = set()
        self.active_connections[event_id].add(websocket)
    
    def disconnect_websocket(self, websocket: WebSocket, event_id: int):
        """
        Remove a WebSocket connection and clean up empty event groups.
        """
        if event_id in self.active_connections:
            self.active_connections[event_id].discard(websocket)
            if not self.active_connections[event_id]:
                del self.active_connections[event_id]
    
    async def broadcast_to_event(self, event_id: int, message: dict):
        """
        Broadcast a message to all connected clients for a specific event.
        """
        if event_id in self.active_connections:
            for connection in self.active_connections[event_id]:
                try:
                    await connection.send_json(message)
                except Exception:
                    # Ignore errors for individual clients that may have disconnected
                    pass
    
    async def handle_websocket_connection(self, websocket: WebSocket, event_id: int):
        """
        Handle the WebSocket connection lifecycle for an event.
        """
        await self.connect_websocket(websocket, event_id)
        try:
            while True:
                # Just keep the connection alive and listen for messages
                await websocket.receive_text()
        except WebSocketDisconnect:
            self.disconnect_websocket(websocket, event_id)
        except Exception:
            # Handle any other exceptions and ensure cleanup
            self.disconnect_websocket(websocket, event_id)
    
    def get_connection_count(self, event_id: int) -> int:
        """
        Get the number of active connections for a specific event.
        """
        return len(self.active_connections.get(event_id, set()))
    
    def get_total_connections(self) -> int:
        """
        Get the total number of active connections across all events.
        """
        return sum(len(connections) for connections in self.active_connections.values())
    
    async def broadcast_to_all_events(self, message: dict):
        """
        Broadcast a message to all connected clients across all events.
        """
        for event_id, connections in self.active_connections.items():
            for connection in connections:
                try:
                    await connection.send_json(message)
                except Exception:
                    # Ignore errors for individual clients that may have disconnected
                    pass

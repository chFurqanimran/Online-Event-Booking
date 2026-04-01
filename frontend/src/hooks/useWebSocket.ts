import { useState, useEffect, useCallback } from 'react';

const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/api/v1/ws';

export const useWebSocket = (eventId?: number) => {
  const [lastMessage, setLastMessage] = useState<any>(null);
  const [readyState, setReadyState] = useState<number>(WebSocket.CLOSED);

  useEffect(() => {
    if (!eventId) return;

    const socket = new WebSocket(`${WS_BASE_URL}/events/${eventId}`);

    socket.onopen = () => {
      setReadyState(WebSocket.OPEN);
      console.log(`Connected to WS for event ${eventId}`);
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setLastMessage(data);
    };

    socket.onclose = () => {
      setReadyState(WebSocket.CLOSED);
      console.log(`Disconnected from WS for event ${eventId}`);
    };

    socket.onerror = (error) => {
      console.error('WebSocket Error:', error);
    };

    return () => {
      socket.close();
    };
  }, [eventId]);

  return { lastMessage, readyState };
};

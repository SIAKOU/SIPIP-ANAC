import { useEffect, useCallback } from 'react';
import { webSocketService, AppSocket, ServerToClientEvents } from '@/shared/services/websocket.service';

/**
 * Custom hook for interacting with the WebSocket service.
 * Automatically connects on mount and disconnects on unmount.
 * Provides a way to subscribe and unsubscribe to WebSocket events.
 *
 * @returns An object with subscribe, unsubscribe functions, and the socket instance.
 */
export const useWebSocket = () => {
  useEffect(() => {
    webSocketService.connect();

    return () => {
      // Disconnect only if it's the last component using the socket (optional, depends on app logic)
      // For now, disconnect on unmount. Consider a reference counter or global state for more complex apps.
      webSocketService.disconnect();
    };
  }, []);

  const subscribe = useCallback(
    <Ev extends keyof ServerToClientEvents>(
      eventName: Ev,
      callback: ServerToClientEvents[Ev]
    ) => {
      webSocketService.on(eventName, callback);
    },
    []
  );

  const unsubscribe = useCallback(
    <Ev extends keyof ServerToClientEvents>(
      eventName: Ev,
      callback: ServerToClientEvents[Ev]
    ) => {
      webSocketService.off(eventName, callback);
    },
    []
  );

  const getSocket = useCallback((): AppSocket | null => {
    return webSocketService.getSocket();
  }, []);

  return { subscribe, unsubscribe, getSocket, webSocketService };
};
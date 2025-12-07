import { io, Socket } from 'socket.io-client';
import {
  Incident,
  WSAcknowledgeAlertPayload,
  WSAlertAcknowledgedData,
  WSCameraJoinedData,
  WSCameraUpdatedData,
  WSClientCountData,
  WSFrameUpdateData,
  WSIncidentUpdatedData,
  WSPongData,
  WSSnapshotCapturedData,
  WSStatusResponseData,
  WSSystemHeartbeatData,
  WSSystemStatusData,
} from '@/shared/types';

// ==================== TYPES ====================

// Define all events emitted by the server to the client
export interface ServerToClientEvents {
  connect: () => void;
  disconnect: (reason: Socket.DisconnectReason) => void;
  system_status: (data: WSSystemStatusData) => void;
  system_heartbeat: (data: WSSystemHeartbeatData) => void;
  camera_updated: (data: WSCameraUpdatedData) => void;
  new_incident: (data: Incident) => void;
  camera_alert: (data: Incident) => void; // Sent to specific camera room
  incident_updated: (data: WSIncidentUpdatedData) => void;
  frame_update: (data: WSFrameUpdateData) => void; // Global frame updates
  camera_frame: (data: WSFrameUpdateData) => void; // For specific camera rooms
  snapshot_captured: (data: WSSnapshotCapturedData) => void;
  camera_joined: (data: WSCameraJoinedData) => void; // Confirmation after joining camera room
  alert_acknowledged: (data: WSAlertAcknowledgedData) => void;
  acknowledgment_success: (data: { alertId: number; message: string }) => void;
  acknowledgment_error: (data: { alertId: number; error: string }) => void;
  status_response: (data: WSStatusResponseData) => void; // Response to client's get_status
  pong: (data: WSPongData) => void; // Response to client's ping
  client_count: (data: WSClientCountData) => void;
  error: (error: Error) => void;
}

// Define all events emitted by the client to the server
interface ClientToServerEvents {
  join_camera: (cameraId: string) => void;
  leave_camera: (cameraId: string) => void;
  acknowledge_alert: (payload: WSAcknowledgeAlertPayload) => void;
  get_status: () => void;
  ping: () => void;
}

// Type for the socket instance
export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

// ==================== WEBSOCKET SERVICE ====================

const WEBSOCKET_URL = import.meta.env.VITE_WEBSOCKET_URL || 'http://localhost:4002';
const RECONNECTION_ATTEMPTS = 5;
const RECONNECTION_DELAY = 3000; // 3 seconds

class WebSocketService {
  private socket: AppSocket | null = null;
  private _isConnected = false;
  private reconnectAttempts = 0;
  private _connectionRefCount = 0; // Add reference count

  getSocket(): AppSocket | null {
    return this.socket;
  }

  isConnected(): boolean {
    return this._isConnected;
  }

  connect() {
    this._connectionRefCount++; // Increment reference count
    
    // If already connected and there are other consumers, just increment refCount and return
    if (this._connectionRefCount > 1 && this.socket && this.socket.connected) {
      console.log(`📡 WebSocket already connected (refCount: ${this._connectionRefCount}).`);
      return; 
    }

    // If socket exists but not connected (e.g., after a transient disconnect), try to reconnect
    if (this.socket && !this.socket.connected) {
        console.log(`Attempting to reconnect WebSocket (refCount: ${this._connectionRefCount}) at ${WEBSOCKET_URL}`);
        this.socket.connect(); // Attempt to reconnect existing socket
        return;
    }

    // If no socket exists, or it's connected with refCount === 1, establish new connection
    console.log(`Attempting to establish new WebSocket connection (refCount: ${this._connectionRefCount}) at ${WEBSOCKET_URL}`);

    this.socket = io(WEBSOCKET_URL, {
      transports: ['websocket', 'polling'], // Prioritize websocket
      reconnectionAttempts: RECONNECTION_ATTEMPTS,
      reconnectionDelay: RECONNECTION_DELAY,
      withCredentials: true, // If authentication cookies are used
      autoConnect: true, // Auto-connect
    });

    this.setupListeners();
  }

  private setupListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this._isConnected = true;
      this.reconnectAttempts = 0;
      console.log('📡 WebSocket connected:', this.socket?.id);
    });

    this.socket.on('disconnect', (reason) => {
      this._isConnected = false;
      console.log('📡 WebSocket disconnected:', reason);
      
      if (reason === 'io server disconnect') {
        // The server forcibly disconnected the client, do not try to reconnect
        console.log('Server initiated disconnect. Not attempting to reconnect via client auto-reconnect logic.');
        this.socket?.offAny(); // Clear all listeners to prevent memory leaks if not reconnecting
        this.socket = null; // Clear socket instance
        this._connectionRefCount = 0; // Reset ref count as connection is permanently lost from server's side
      } else if (this._connectionRefCount > 0 && this.reconnectAttempts < RECONNECTION_ATTEMPTS) {
        // Only attempt reconnect if there are active consumers AND we haven't reached max attempts
        this.reconnectAttempts++;
        console.log(`Attempting reconnect ${this.reconnectAttempts}/${RECONNECTION_ATTEMPTS} (refCount: ${this._connectionRefCount})...`);
      } else if (this._connectionRefCount === 0) {
        console.log('No active consumers. WebSocket will not attempt to reconnect.');
        this.socket?.offAny(); // Clear listeners for a clean shutdown
        this.socket = null; // Clear socket instance
      }
      else {
        console.error('Max reconnection attempts reached or no active consumers. Please refresh page or check network.');
      }
    });

    this.socket.on('connect_error', (err) => {
      this._isConnected = false;
      console.error('📡 WebSocket connection error:', err.message);
    });

    this.socket.on('error', (err) => {
      console.error('📡 WebSocket generic error:', err.message);
    });
    
    // Log all incoming events (optional, for debugging)
    // this.socket.onAny((event, ...args) => {
    //   console.log(`[WS Event] ${event}`, args);
    // });
  }

  disconnect() {
    this._connectionRefCount--; // Decrement reference count
    console.log(`📡 Disconnect called (refCount: ${this._connectionRefCount}).`);

    if (this._connectionRefCount <= 0 && this.socket) {
      console.log('📡 All consumers disconnected. Closing WebSocket...');
      this.socket.offAny(); // Remove all listeners
      this.socket.disconnect(); // This will trigger the 'disconnect' event on the server
      this.socket = null;
      this._isConnected = false;
      this._connectionRefCount = 0; // Ensure it's not negative
    } else if (this.socket && this.socket.connected) {
        // If there are still active consumers and the socket is connected, keep it open
        console.log(`📡 Still active consumers (${this._connectionRefCount}). Keeping WebSocket open.`);
    } else if (this.socket && !this.socket.connected) {
        // If no active consumers and socket is not connected, just clean up
        console.log(`No active consumers and socket not connected. Clearing socket instance.`);
        this.socket?.offAny();
        this.socket = null;
        this._isConnected = false;
        this._connectionRefCount = 0;
    }
  }

  // === Client-to-Server Event Emitters ===
  joinCameraRoom(cameraId: string) {
    if (this.socket?.connected) {
      this.socket.emit('join_camera', cameraId);
    } else {
      console.warn('WebSocket not connected. Cannot join camera room.');
    }
  }

  leaveCameraRoom(cameraId: string) {
    if (this.socket?.connected) {
      this.socket.emit('leave_camera', cameraId);
    } else {
      console.warn('WebSocket not connected. Cannot leave camera room.');
    }
  }

  acknowledgeAlert(payload: WSAcknowledgeAlertPayload) {
    if (this.socket?.connected) {
      this.socket.emit('acknowledge_alert', payload);
    } else {
      console.warn('WebSocket not connected. Cannot acknowledge alert.');
    }
  }

  getStatus() {
    if (this.socket?.connected) {
      this.socket.emit('get_status');
    } else {
      console.warn('WebSocket not connected. Cannot get status.');
    }
  }

  ping() {
    if (this.socket?.connected) {
      this.socket.emit('ping');
    } else {
      console.warn('WebSocket not connected. Cannot send ping.');
    }
  }

  // === Server-to-Client Event Listeners ===
  on<Ev extends keyof ServerToClientEvents>(event: Ev, callback: ServerToClientEvents[Ev]) {
    this.socket?.on(event, callback as any);
  }

  off<Ev extends keyof ServerToClientEvents>(event: Ev, callback: ServerToClientEvents[Ev]) {
    this.socket?.off(event, callback as any);
  }
}

// Export a singleton instance of the WebSocketService
export const webSocketService = new WebSocketService();
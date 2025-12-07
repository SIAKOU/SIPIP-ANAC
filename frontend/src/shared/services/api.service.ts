import axios, { AxiosInstance } from 'axios';
import {
  Camera,
  CreateAlertPayload,
  CreateCameraPayload,
  Incident,
  IncidentSearchBody,
  IncidentStatsAPIResponse,
  GetIncidentsQuery,
  Pagination,
  StreamFramePayload,
  StreamSnapshotPayload,
  SystemLog,
  SystemStatusResponse,
  SystemBackupPayload,
  UpdateCameraPayload,
  UpdateIncidentStatusPayload,
  User, // Added
  CreateUserPayload, // Added
  UpdateUserPayload, // Added
  SystemSettings, // Added
  UserSettings, // Added
} from '@/shared/types';

// ==================== AXIOS INSTANCE SETUP ====================

const API_BASE_URL = import.meta.env.VITE_BACKEND_API_URL || 'http://localhost:4002/api';

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds timeout
});

// Request interceptor (e.g., for attaching JWT token)
apiClient.interceptors.request.use(
  (config) => {
    // const token = localStorage.getItem('jwt_token'); // Example for JWT
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor for handling data
apiClient.interceptors.response.use(
  (response) => {
    // Automatically parse JSON strings within objects_detected, metadata, etc. if needed
    // This could be a more complex recursive function for deeper parsing
    if (response.data && typeof response.data === 'object') {
      const parseJsonFields = (obj: any) => {
        if (obj && typeof obj === 'object') {
          for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
              if (typeof obj[key] === 'string') {
                try {
                  const parsed = JSON.parse(obj[key]);
                  // Avoid parsing simple strings that look like JSON but aren't intended as such
                  if (typeof parsed === 'object' && parsed !== null) {
                    obj[key] = parsed;
                  }
                } catch (e) {
                  // Not a JSON string, ignore
                }
              } else if (typeof obj[key] === 'object') {
                parseJsonFields(obj[key]); // Recursively parse nested objects
              }
            }
          }
        }
      };

      if (Array.isArray(response.data.incidents)) {
        response.data.incidents.forEach(parseJsonFields);
      } else if (response.data.incident) { // For single incident response
        parseJsonFields(response.data.incident);
      } else {
        parseJsonFields(response.data);
      }
    }
    return response.data;
  },
  (error) => {
    // Global error handling: log, show toast, redirect for auth errors
    console.error('API Error:', error.response?.data?.error || error.message, error.response);
    // if (error.response?.status === 401) {
    //   // Handle unauthorized access, e.g., redirect to login
    // }
    return Promise.reject(error.response?.data || error);
  },
);

// ==================== API SERVICE DEFINITION ====================

export const apiService = {
  // === Health Endpoint ===
  getHealth: (): Promise<SystemStatusResponse> => apiClient.get('/health'),

  // === Camera Endpoints ===
  getCameras: (): Promise<Camera[]> => apiClient.get('/cameras'),
  getCameraById: (id: string): Promise<Camera> => apiClient.get(`/cameras/${id}`),
  createCamera: (payload: CreateCameraPayload): Promise<{ success: boolean; message: string; camera: Camera }> =>
    apiClient.post('/cameras', payload),
  updateCamera: (id: string, payload: UpdateCameraPayload): Promise<{ success: boolean; message: string }> =>
    apiClient.put(`/cameras/${id}`, payload),
  deleteCamera: (id: string): Promise<{ success: boolean; message: string }> =>
    apiClient.delete(`/cameras/${id}`),

  // === Incident Endpoints ===
  getIncidents: (query: GetIncidentsQuery): Promise<{ incidents: Incident[]; pagination: Pagination }> =>
    apiClient.get('/incidents', { params: query }),
  getIncidentById: (id: number): Promise<Incident> => apiClient.get(`/incidents/${id}`),
  createAlert: (payload: CreateAlertPayload): Promise<{ success: boolean; message: string; incident_id: number; generated_incident_id: string; timestamp: string }> =>
    apiClient.post('/alerts', payload),
  updateIncidentStatus: (id: number, payload: UpdateIncidentStatusPayload): Promise<{ success: boolean; message: string }> =>
    apiClient.put(`/incidents/${id}/status`, payload),
  searchIncidents: (payload: IncidentSearchBody): Promise<{ incidents: Incident[]; pagination: Pagination }> =>
    apiClient.post('/incidents/search', payload),
  getIncidentStats: (query: { period?: string; camera_id?: string }): Promise<IncidentStatsAPIResponse> =>
    apiClient.get('/incidents/stats', { params: query }),

  // === Streaming Endpoints ===
  // Note: These are typically for backend-to-backend communication or specific client scenarios.
  // The frontend usually consumes stream data via WebSockets.
  postStreamFrame: (payload: StreamFramePayload): Promise<{ success: boolean; received: boolean; timestamp: string; objects_detected: number }> =>
    apiClient.post('/stream/frame', payload),
  postStreamSnapshot: (payload: StreamSnapshotPayload): Promise<{ success: boolean; message: string; filename: string; filepath: string }> =>
    apiClient.post('/stream/snapshot', payload),

  // === System Endpoints ===
  getSystemInfo: (): Promise<SystemStatusResponse> => apiClient.get('/system/info'),
  getSystemLogs: (query: { level?: string; module?: string; limit?: number; offset?: number }): Promise<SystemLog[]> =>
    apiClient.get('/system/logs', { params: query }),
  triggerBackup: (payload?: SystemBackupPayload): Promise<{ success: boolean; message: string; backup_path: string }> =>
    apiClient.post('/system/backup', payload || { type: 'database' }),

  // === AI Endpoints (Placeholder) ===
  postAIAssistantChat: (message: string, history?: { role: 'user' | 'ai'; content: string }[]): Promise<{ response: string }> =>
    apiClient.post('/ai/chat', { message, history }),

  // === User Endpoints (Placeholders for future implementation) ===
  getUsers: (): Promise<User[]> => apiClient.get('/users'),
  getUserById: (id: string): Promise<User> => apiClient.get(`/users/${id}`),
  createUser: (payload: CreateUserPayload): Promise<{ success: boolean; message: string; user: User }> =>
    apiClient.post('/users', payload),
  updateUser: (id: string, payload: UpdateUserPayload): Promise<{ success: boolean; message: string; user: User }> =>
    apiClient.put(`/users/${id}`, payload),
  deleteUser: (id: string): Promise<{ success: boolean; message: string }> =>
    apiClient.delete(`/users/${id}`),

  // === Settings Endpoints (Placeholders for future implementation) ===
  getSystemSettings: (): Promise<SystemSettings[]> => apiClient.get('/settings/system'),
  updateSystemSettings: (key: string, value: string): Promise<{ success: boolean; message: string; setting: SystemSettings }> =>
    apiClient.put(`/settings/system/${key}`, { value }),
  getUserSettings: (userId: string): Promise<UserSettings[]> => apiClient.get(`/settings/user/${userId}`),
  updateUserSettings: (userId: string, key: string, value: string): Promise<{ success: boolean; message: string; setting: UserSettings }> =>
    apiClient.put(`/settings/user/${userId}/${key}`, { value }),
};
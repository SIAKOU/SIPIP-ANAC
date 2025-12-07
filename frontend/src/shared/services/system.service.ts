import { apiService } from './api.service';
import {
  SystemLog,
  SystemStatusResponse,
  SystemBackupPayload,
  StreamFramePayload,
  StreamSnapshotPayload,
} from '@/shared/types';

/**
 * Service for managing system-related API calls.
 */
export const systemService = {
  /**
   * Retrieves various system information and statistics.
   * @returns A promise that resolves to a SystemStatusResponse object.
   */
  getSystemInfo: (): Promise<SystemStatusResponse> => {
    return apiService.getSystemInfo();
  },

  /**
   * Retrieves system logs with optional filtering and pagination.
   * @param query The query parameters for filtering and pagination.
   * @returns A promise that resolves to an array of SystemLog objects.
   */
  getSystemLogs: (
    query: { level?: string; module?: string; limit?: number; offset?: number },
  ): Promise<SystemLog[]> => {
    return apiService.getSystemLogs(query);
  },

  /**
   * Triggers a database backup.
   * @param payload The type of backup to perform (e.g., 'database').
   * @returns A promise that resolves to a success message and backup path.
   */
  triggerBackup: (
    payload?: SystemBackupPayload,
  ): Promise<{ success: boolean; message: string; backup_path: string }> => {
    return apiService.triggerBackup(payload);
  },

  /**
   * Posts a video frame with detections to the stream endpoint.
   * Note: This is primarily for backend-to-backend communication, but exposed via API.
   * @param payload The frame data with detections.
   * @returns A promise that resolves to a success confirmation.
   */
  postStreamFrame: (
    payload: StreamFramePayload,
  ): Promise<{ success: boolean; received: boolean; timestamp: string; objects_detected: number }> => {
    return apiService.postStreamFrame(payload);
  },

  /**
   * Posts a base64 encoded image to be saved as a snapshot.
   * @param payload The snapshot data.
   * @returns A promise that resolves to a success message with filename and filepath.
   */
  postStreamSnapshot: (
    payload: StreamSnapshotPayload,
  ): Promise<{ success: boolean; message: string; filename: string; filepath: string }> => {
    return apiService.postStreamSnapshot(payload);
  },

  /**
   * Performs a health check on the backend.
   * @returns A promise that resolves to a SystemStatusResponse (simplified for health).
   */
  getHealth: (): Promise<SystemStatusResponse> => {
    return apiService.getHealth();
  },
};

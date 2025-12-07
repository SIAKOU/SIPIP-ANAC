import { apiService } from './api.service';
import { Camera, CreateCameraPayload, UpdateCameraPayload } from '@/shared/types';

/**
 * Service for managing camera-related API calls.
 */
export const cameraService = {
  /**
   * Fetches all cameras from the API.
   * @returns A promise that resolves to an array of Camera objects.
   */
  getAllCameras: (): Promise<Camera[]> => {
    return apiService.getCameras();
  },

  /**
   * Fetches a single camera by its ID.
   * @param id The ID of the camera to fetch.
   * @returns A promise that resolves to a Camera object.
   */
  getCamera: (id: string): Promise<Camera> => {
    return apiService.getCameraById(id);
  },

  /**
   * Creates a new camera.
   * @param payload The data for the new camera.
   * @returns A promise that resolves to the created Camera object.
   */
  createCamera: async (payload: CreateCameraPayload): Promise<Camera> => {
    const response = await apiService.createCamera(payload);
    return response.camera;
  },

  /**
   * Updates an existing camera.
   * @param id The ID of the camera to update.
   * @param payload The partial data to update the camera with.
   * @returns A promise that resolves to the updated Camera object.
   */
  updateCamera: async (id: string, payload: UpdateCameraPayload): Promise<Camera> => {
    await apiService.updateCamera(id, payload);
    // After successful update, fetch the latest camera details
    return apiService.getCameraById(id);
  },

  /**
   * Deletes a camera by its ID.
   * @param id The ID of the camera to delete.
   * @returns A promise that resolves to void.
   */
  deleteCamera: async (id: string): Promise<void> => {
    await apiService.deleteCamera(id);
    return;
  },
};

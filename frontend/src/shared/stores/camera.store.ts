import { create } from 'zustand';
import { Camera } from '@/shared/types';
import { cameraService } from '@/shared/services/camera.service';
import { persist, createJSONStorage } from 'zustand/middleware'; // For persisting camera settings or preferences

interface CameraState {
  cameras: Camera[];
  selectedCameraId: string | null;
  loading: boolean;
  error: string | null;
  fetchCameras: () => Promise<void>;
  addCamera: (camera: Camera) => void;
  updateCamera: (id: string, updatedFields: Partial<Camera>) => void;
  removeCamera: (id: string) => void;
  setSelectedCamera: (id: string | null) => void;
  setCameraStatus: (id: string, status: Camera['status']) => void;
}

export const useCameraStore = create<CameraState>()(
  persist(
    (set, _get) => ({
      cameras: [],
      selectedCameraId: null,
      loading: false,
      error: null,
      fetchCameras: async () => {
        set({ loading: true, error: null });
        try {
          const fetchedCameras = await cameraService.getAllCameras();
          // Initialize status for cameras if not present, useful for UI
          const camerasWithStatus = fetchedCameras.map(cam => ({
            ...cam,
            status: cam.status || 'offline'
          }));
          set({ cameras: camerasWithStatus, loading: false });
        } catch (error: any) {
          console.error('Failed to fetch cameras:', error);
          set({ error: error.message || 'Failed to fetch cameras', loading: false });
        }
      },
      addCamera: (camera) => {
        set((state) => ({ cameras: [...state.cameras, { ...camera, status: camera.status || 'offline' }] }));
      },
      updateCamera: (id, updatedFields) => {
        set((state) => ({
          cameras: state.cameras.map((cam) =>
            cam.id === id ? { ...cam, ...updatedFields } : cam
          ),
        }));
      },
      removeCamera: (id) => {
        set((state) => ({
          cameras: state.cameras.filter((cam) => cam.id !== id),
          selectedCameraId: state.selectedCameraId === id ? null : state.selectedCameraId,
        }));
      },
      setSelectedCamera: (id) => set({ selectedCameraId: id }),
      setCameraStatus: (id, status) => {
        set((state) => ({
          cameras: state.cameras.map((cam) =>
            cam.id === id ? { ...cam, status } : cam
          ),
        }));
      }
    }),
    {
      name: 'camera-storage', // unique name for localStorage
      partialize: (state) => ({ selectedCameraId: state.selectedCameraId }), // Only persist selected camera ID
      storage: createJSONStorage(() => localStorage), // Use storage option
    }
  )
);

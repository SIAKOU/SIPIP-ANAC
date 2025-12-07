import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid'; // For unique notification IDs

// Need to install uuid: npm install uuid @types/uuid
// Or manually import it in package.json devDependencies

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  description?: string;
  duration?: number; // Duration in ms, 0 for infinite, default to 5000ms
  timestamp: Date;
}

interface NotificationState {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => string;
  removeNotification: (id: string) => void;
  clearAllNotifications: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  addNotification: (notification) => {
    const id = uuidv4();
    const newNotification: Notification = {
      id,
      timestamp: new Date(),
      duration: 5000, // Default duration
      ...notification,
    };
    set((state) => ({ notifications: [...state.notifications, newNotification] }));
    return id;
  },
  removeNotification: (id) => {
    set((state) => ({ notifications: state.notifications.filter((n) => n.id !== id) }));
  },
  clearAllNotifications: () => {
    set({ notifications: [] });
  },
}));

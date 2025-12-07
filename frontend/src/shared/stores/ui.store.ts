import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface UIState {
  isSidebarOpen: boolean;
  theme: 'light' | 'dark' | 'system';
  toggleSidebar: () => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      isSidebarOpen: true, // Default state
      theme: 'system', // Default theme
      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'ui-storage', // unique name for localStorage
      storage: createJSONStorage(() => localStorage), // Use the new 'storage' option
      partialize: (state) => ({ theme: state.theme, isSidebarOpen: state.isSidebarOpen }), // Persist only theme and sidebar state
    },
  ),
);
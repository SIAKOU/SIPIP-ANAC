import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Define a basic user type based on potential JWT payload or user info
export interface User {
  id: string;
  username: string;
  roles: string[]; // e.g., ['admin', 'viewer']
  token: string;
  expiresAt: number; // Unix timestamp
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
  login: (user: Omit<User, 'expiresAt'>, expiresInSeconds: number) => void;
  logout: () => void;
  checkTokenExpiration: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      token: null,
      login: (user, expiresInSeconds) => {
        const expiresAt = Date.now() + expiresInSeconds * 1000; // Calculate expiration
        const fullUser = { ...user, expiresAt };
        set({
          user: fullUser,
          isAuthenticated: true,
          token: user.token,
        });
      },
      logout: () => {
        set({ user: null, isAuthenticated: false, token: null });
      },
      checkTokenExpiration: () => {
        const { user, logout } = get();
        if (user && user.expiresAt && Date.now() >= user.expiresAt) {
          console.log('JWT Token expired. Logging out.');
          logout();
        }
      },
    }),
    {
      name: 'auth-storage', // unique name for localStorage
      getStorage: () => localStorage, // (optional) by default the 'localStorage' is used
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated, token: state.token }),
    },
  ),
);

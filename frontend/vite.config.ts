import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:4002', // Backend API
        changeOrigin: true,
        secure: false,
        ws: true, // Proxy websockets
      },
      '/storage': {
        target: 'http://localhost:4002', // Backend static storage
        changeOrigin: true,
        secure: false,
      },
      '/socket.io': { // WebSocket proxy
        target: 'ws://localhost:4002',
        ws: true,
        changeOrigin: true,
      },
    },
  },
  build: {
    // Enable chunk splitting for better caching
    rollupOptions: {
      output: {
        manualChunks: {
          // Separate vendor chunks for better caching
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'ui-vendor': ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-tabs'],
          'chart-vendor': ['recharts'],
          'animation-vendor': ['framer-motion'],
          'state-vendor': ['zustand', '@tanstack/react-query'],
          'util-vendor': ['axios', 'dayjs', 'uuid']
        }
      }
    }
  }
});
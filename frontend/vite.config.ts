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
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    css: true,
  }
});
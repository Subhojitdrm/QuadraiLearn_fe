import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy API requests to your PHP backend
      '/api': {
        target: 'https://quadrailearn.quadravise.com', // Your PHP server address
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, '/api'),
      },
      // If you have another service for PDFs, you can add it here too
      '/pdf-service': {
        target: 'http://localhost:3001', // Example: Node.js service on port 3001
        changeOrigin: true,
      },
    },
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
});
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const demoMode = mode === 'demo';
  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      ...(demoMode ? {} : {
        proxy: {
          '/api': { target: 'http://localhost:5000', changeOrigin: true },
          '/ws': { target: 'ws://localhost:5000', ws: true }
        }
      })
    }
  };
});

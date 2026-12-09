import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxies /api requests to Spring Boot / Prisma / Node API (port 8080 by default, or VITE_API_TARGET)
const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:8080';

export default defineConfig(({ mode }) => {
  const isGhPages = mode === 'ghpages';
  return {
    base: isGhPages ? './' : '/',
    plugins: [react()],
    build: isGhPages
      ? {
          outDir: '..',
          emptyOutDir: false,
          copyPublicDir: false
        }
      : {
          outDir: 'dist'
        },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true
        }
      }
    }
  };
});

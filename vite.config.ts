import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The web app runs on 5173 and talks to the FixMate API on 5174.
// Everything under /api is proxied so the browser never deals with CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5174',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5174',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})

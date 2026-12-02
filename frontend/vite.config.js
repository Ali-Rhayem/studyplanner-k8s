import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // during local development forward /api calls to the Express server
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})

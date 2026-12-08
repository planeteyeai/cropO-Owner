import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const RAILWAY_API = 'https://cropeye-mobilebackend-production.up.railway.app'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: RAILWAY_API,
        changeOrigin: true,
        secure: true,
      },
    },
  },
})

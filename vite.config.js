import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: parseInt(process.env.VITE_PORT),
    proxy: {
      '/api': 'http://localhost:5174/api',
      '/auth': {
        target: 'http://localhost:5174',
        changeOrigin: true,
        secure: false,
      },
    }
  }
})

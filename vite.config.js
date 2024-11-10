import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: parseInt(process.env.VITE_PORT) || 5173
  },
  // Port for the frontend dev server
  // ${process.env.BACKEND_PORT}
    // proxy: {
    //   '/api': {
    //     target: `http://localhost:5174`, // Backend server
    //     changeOrigin: true,
    //     configure: (proxy) => {
    //       proxy.on('proxyReq', (proxyReq, req) => {
    //         console.log(`Proxying request to: ${req.url}`);
    //       });
    //       proxy.on('proxyRes', (proxyRes, req) => {
    //         console.log(`Received response from backend for: ${req.url}`);
    //       });
    //     },
    //     rewrite: (path) => path.replace(/^\/api/, '') // Optional: rewrites URL if needed
    //   }
    // }

    proxy: {
      '/api': 'http://localhost:5174/api'
    }
})

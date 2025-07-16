import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 8080,           
    host: true,
    strictPort: true,
    open: true,
    hmr: {
        host: 'localhost',
        port: 8080,
        clientPort: 80,
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 8080,           
    host: true,
    strictPort: true,
    open: false,//一時的に変更
    hmr: {
        host: 'localhost',
        port: 8080,
        clientPort: 8080,
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
})

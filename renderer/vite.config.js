// renderer/vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  base: './',          // <<--- IMPORTANT: use relative paths for packaged app
  plugins: [react()],
  // ...any other existing config
})

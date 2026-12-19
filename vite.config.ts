import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Phaser alone is ~1.2 MB; it is isolated in the lazy-loaded puzzle chunk.
    chunkSizeWarningLimit: 1500,
  },
})

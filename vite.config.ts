import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  optimizeDeps: {
    // SQLite Wasm must not be pre-bundled
    exclude: ['@sqlite.org/sqlite-wasm'],
  },
  server: {
    headers: {
      // Required for SharedArrayBuffer (used by SQLite Wasm OPFS)
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
})

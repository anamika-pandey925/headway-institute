import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // 127.0.0.1 and port 3000 avoid Windows 'EACCES' errors on the default port 5173
  server: { host: '127.0.0.1', port: 3000 },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@firebase/firestore') || id.includes('firebase/firestore')) return 'firebase-firestore'
            if (id.includes('@firebase/auth') || id.includes('firebase/auth')) return 'firebase-auth'
            if (id.includes('firebase')) return 'firebase-core'
            if (id.includes('framer-motion')) return 'framer-motion'
            if (id.includes('lucide-react')) return 'icons'
            if (id.includes('react-router')) return 'router'
          }
        },
      },
    },
  },
})

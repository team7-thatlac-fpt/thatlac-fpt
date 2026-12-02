import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The client always calls relative /api URLs; Vite forwards them to the Express server.
// The API port comes from server/.env (PORT) so there is only one place to change it.
try {
  process.loadEnvFile(new URL('../server/.env', import.meta.url))
} catch {
  // No server/.env yet: use the default port.
}
const apiPort = process.env.PORT ?? '3000'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': `http://localhost:${apiPort}`,
    },
  },
})

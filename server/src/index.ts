import { createApp } from './app.js'

// Load server/.env if it exists (Node 22 built-in, no dotenv needed).
try {
  process.loadEnvFile()
} catch {
  // No .env file: fall back to the defaults below.
}

const port = Number(process.env.PORT ?? 3000)

createApp().listen(port, () => {
  console.info(`API listening on http://localhost:${port}`)
})

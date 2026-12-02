import { defineConfig, devices } from '@playwright/test'

// Own ports and own database, so E2E never collides with `npm run dev` or touches dev.db.
const API_PORT = '3100'
const WEB_URL = 'http://localhost:5273'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: WEB_URL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npx prisma migrate deploy --schema server/prisma/schema.prisma && npm run dev -w server',
      url: `http://localhost:${API_PORT}/api/health`,
      env: { PORT: API_PORT, DATABASE_URL: 'file:./e2e.db' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: 'npm run dev -w client -- --port 5273 --strictPort',
      url: WEB_URL,
      env: { PORT: API_PORT },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})

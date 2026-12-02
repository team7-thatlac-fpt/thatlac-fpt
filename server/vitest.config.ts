import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // A separate SQLite file (server/prisma/test.db): tests never touch dev.db.
    env: { DATABASE_URL: 'file:./test.db' },
    globalSetup: './tests/global-setup.ts',
    fileParallelism: false, // all files share one SQLite database
    passWithNoTests: true,
  },
})

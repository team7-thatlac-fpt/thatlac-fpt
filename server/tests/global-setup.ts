import { execSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

// Start every run from an empty test database with all migrations applied.
export default function setup() {
  const database = new URL('../prisma/test.db', import.meta.url)
  rmSync(database, { force: true })
  // An empty file first: on a fresh Windows clone (Node 22.16) `migrate deploy` failed with
  // "Schema engine error" when the SQLite file did not exist yet (reported in the PR #8 review).
  writeFileSync(database, '')
  execSync('npx prisma migrate deploy', {
    cwd: root,
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'pipe',
  })
}

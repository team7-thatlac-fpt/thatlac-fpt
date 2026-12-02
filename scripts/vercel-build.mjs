// Vercel build: same Prisma models as local SQLite, generated for PostgreSQL (Neon).
import { execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const run = (command, env = {}) =>
  execSync(command, { stdio: 'inherit', env: { ...process.env, ...env } })

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set (connect a Postgres database)')

const source = readFileSync('server/prisma/schema.prisma', 'utf8')
const postgres = source.replace('provider = "sqlite"', 'provider = "postgresql"')
if (postgres === source) throw new Error('Could not switch the datasource provider')
mkdirSync('server/prisma/postgres', { recursive: true })
writeFileSync('server/prisma/postgres/schema.prisma', postgres)

const schema = '--schema server/prisma/postgres/schema.prisma'
run(`npx prisma generate ${schema}`)
// Schema changes go over the direct connection. No --accept-data-loss: a destructive change fails the build.
run(`npx prisma db push --skip-generate ${schema}`, {
  DATABASE_URL: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
})
run('npm run build -w server')
run('node server/scripts/seed.mjs')
run('npm run build -w client')

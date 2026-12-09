// Vercel build: the same Prisma models as local SQLite, switched to PostgreSQL (Neon).
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const run = (command, env = {}) =>
  execSync(command, { stdio: 'inherit', env: { ...process.env, ...env } })

// This script rewrites the schema file, which is only safe on Vercel's throw-away checkout.
if (!process.env.VERCEL) throw new Error('scripts/vercel-build.mjs only runs on Vercel')
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set (connect a Postgres database)')

const file = 'server/prisma/schema.prisma'
const source = readFileSync(file, 'utf8')
const postgres = source.replace('provider = "sqlite"', 'provider = "postgresql"')
if (postgres === source && !source.includes('provider = "postgresql"')) {
  throw new Error('Could not switch the datasource provider')
}
// Rewritten in place: Vercel reinstalls after the build, and that regenerates the
// Prisma client from this file. A separate copy of the schema was overwritten that way.
writeFileSync(file, postgres)

run('npx prisma generate --schema ' + file)
// Schema changes go over the direct connection. No --accept-data-loss: a destructive change fails the build.
run('npx prisma db push --skip-generate --schema ' + file, {
  DATABASE_URL: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
})
run('npm run build -w server')
run('node server/scripts/seed.mjs')
run('node server/scripts/seed-bulk.mjs')
run('node server/scripts/seed-photos.mjs')
run('npm run build -w client')

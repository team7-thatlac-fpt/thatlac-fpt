# Runbook – <Product>

## Service overview
- Frontend URL:            Backend URL:            Health check: `GET /health`
- Hosting: Vercel / Render      Database: Neon / Supabase (PostgreSQL)
- Owners (on-call this week):

## Run locally
```bash
cp .env.example .env
npm install
npm run dev
```

## Environment variables
| Name | Where set | Purpose |
|------|-----------|---------|
| DATABASE_URL | Render env | DB connection |
| JWT_SECRET | Render env | signs login tokens |

## Deploy
Describe the exact steps (for example: merge to `main` → auto deploy). How to check that the deploy succeeded.

## Roll back
Exact steps to go back to the previous working version.

## Known issues / common alerts
| Symptom | Likely cause | First action |
|---------|-------------|--------------|

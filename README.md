# Thất Lạc FPT

**Live demo: https://thatlac-fpt.vercel.app** · [Architecture](docs/ARCHITECTURE.md) · [Use cases](docs/USE_CASES.md) · [Demo script](docs/DEMO.md)

Lost & found for FPT University students – Team 7, *The Modern AI Software Developer* (AI COURSE 4_04).

Finders post found items without exposing personal data; owners search the list and claim an item by answering the finder's verification question.
Spec: [`docs/PRD.md`](docs/PRD.md) · Problem: [`docs/problem-statement.md`](docs/problem-statement.md) · Agent rules: [`CLAUDE.md`](CLAUDE.md)

| Part | Stack | Folder |
|------|-------|--------|
| Frontend | React 19 + Vite + TypeScript | `client/` |
| Backend | Node.js + Express 5 + TypeScript | `server/` |
| Database | Prisma 6 + SQLite (`server/prisma/dev.db`) | `server/prisma/` |
| Validation | zod 4 | `server/src/schemas/` |

Demo data locally (optional): set `SEED_ADMIN_PASSWORD` and `SEED_MEMBER_PASSWORD`, then `npm run seed`.

## Prerequisites
- **Node.js 22.22.2 or newer** (24.15+ and 26+ also work; check with `node -v`) and npm 10+ (`npm -v`). The test tools (jsdom 31, undici 8) need this; older Node 22 releases still install but print `EBADENGINE` warnings, so upgrade Node first.
- Git

## Setup (first time)
Run every command from the repo root.

```bash
# 1. Get the code
git clone <repo-url> thatlac-fpt
cd thatlac-fpt

# 2. Install all workspaces (client + server); this also generates the Prisma client
npm install

# 3. Create your local env file from the example (it contains no secrets)
cp server/.env.example server/.env
#    Windows PowerShell:  Copy-Item server/.env.example server/.env

# 4. Create the SQLite database and apply all migrations (run again after every git pull)
npm run db:migrate
```

## Run (every day)
```bash
npm run dev
```
This starts both apps:
- Web app: **http://localhost:5173** (if 5173 is busy, Vite picks the next free port and prints it, e.g. 5174)
- API: **http://localhost:3000/api/found-items** (health check: `/api/health`)

Stop with `Ctrl + C`.

## Other commands
| Command | What it does |
|---------|--------------|
| `npm run lint` | oxlint on the whole repo |
| `npm run typecheck` | TypeScript check of server and client |
| `npm run build` | production build of server (`server/dist`) and client (`client/dist`) |
| `cd server && npx prisma migrate dev --name <change>` | create a new migration after editing `schema.prisma` |
| `cd server && npx prisma studio` | browse the database in the browser |
| `npm test` | unit + API tests (uses its own `test.db`) |
| `npm run test:e2e` | Playwright end-to-end test; first time run `npx playwright install chromium` |

## API (US-01 to US-04)
| Method | Path | Result |
|--------|------|--------|
| GET | `/api/found-items?q=&category=&status=` | 200, list (newest first). All filters are optional; `q` ignores case and Vietnamese diacritics. 400 for an unknown category or status |
| GET | `/api/found-items/:id` | 200, or 404 `{ "error": "Found item not found" }` |
| POST | `/api/found-items` | 201, or 400 `{ "error": "..." }` |
| PUT | `/api/found-items/:id` | 200, 400 or 404 |
| DELETE | `/api/found-items/:id` | 204 or 404 |
| POST | `/api/found-items/:id/return` | 200 item with status `returned`; 404; 409 if already returned |
| POST | `/api/found-items/:id/claims` | body `{ claimantName, claimantContact, answer }`. 200 `{ finderName, finderContact, keptAt }`; 403 wrong answer; 429 after 3 wrong tries; 409 already returned |

`finderContact` is returned only by a successful claim. The verification answer and its hash are never returned.

## Troubleshooting
| Problem | Fix |
|---------|-----|
| `Error: listen EADDRINUSE :::3000` (port in use) | Stop the other process using port 3000, **or** change `PORT=3001` in `server/.env` and run `npm run dev` again; the Vite proxy reads the same file. |
| `Port 5173 is in use, trying another one...` | Not an error: open the URL Vite prints (e.g. http://localhost:5174). |
| `Cannot find module '.prisma/client'` / `@prisma/client did not initialize yet` | `cd server && npx prisma generate` |
| `The table main.FoundItem does not exist` | You skipped step 4: run `npm run db:migrate`. |
| Prisma hangs after `npm run db:migrate -- --name x` | Do not pass `--name` through the root script; run `cd server && npx prisma migrate dev --name x`. |
| Vietnamese text becomes `?` when testing with `curl` on Windows | That is curl's console encoding, not the app. Use the web app, or send JSON from a UTF-8 file: `curl -X POST ... --data-binary @item.json`. |
| A script does not run in PowerShell | Use Git Bash, or the PowerShell command shown above. |

# CLAUDE.md

## Project
Thất Lạc FPT – a lost & found web app for FPT University students: finders post found items, owners search them and claim one by answering the finder's verification question.
Spec: `docs/PRD.md` (user stories US-01..US-04 are Must, all built). Problem: `docs/problem-statement.md`.

## Stack
- `client/`: React 19 + Vite + TypeScript (plain CSS, no UI library, no router yet)
- `server/`: Node.js 22 + Express 5 + TypeScript, run with `tsx`
- DB: Prisma ORM **6.x** + SQLite (`server/prisma/dev.db`). PostgreSQL from Session 9.
  Prisma is pinned to 6.19.x on purpose: `npm install prisma` (tag `latest`) currently installs a 8.0 release candidate. Do not upgrade.
- Validation: zod 4 (server side, in `server/src/schemas/`)
- Monorepo: npm workspaces `client` and `server`; `concurrently` runs both in dev.
- Lint: oxlint (root). Tests: Vitest, Supertest, Testing Library, Playwright. CI: `.github/workflows/ci.yml`.

## Commands (run from the repo root)
- Install:        `npm install`
- Env file:       `cp server/.env.example server/.env`
- DB migrate:     `npm run db:migrate`  (applies existing migrations; = `cd server && npx prisma migrate dev`)
- New migration:  `cd server && npx prisma migrate dev --name <change>`
  Do NOT run `npm run db:migrate -- --name x`: the inner `npm run -w` swallows `--name`, and Prisma then waits forever for a name.
- Dev (both):     `npm run dev`   # client http://localhost:5173, API http://localhost:3000
- Dev server:     `npm run dev -w server`
- Dev client:     `npm run dev -w client`
- Lint:           `npm run lint`
- Type check:     `npm run typecheck`
- Build:          `npm run build`
- Test (unit + API): `npm test`   (server: `server/tests/`, client: `client/src/**/*.test.tsx`)
- Test one file:  `npm test -w server -- tests/claims.test.ts`
- E2E:            `npm run test:e2e`   (first time: `npx playwright install chromium`)
- E2E with UI:    `npx playwright test --ui`
- DB browser:     `cd server && npx prisma studio`

## Folder structure
```
client/src/
  main.tsx, App.tsx        entry + layout
  pages/                   one file per page (FoundItemsPage.tsx)
  components/              reusable UI pieces (FoundItemForm.tsx, FoundItemCard.tsx)
  api/                     fetch helpers that call /api/* (foundItems.ts)
  types.ts                 shared client types
server/src/
  index.ts                 starts the HTTP server (reads PORT)
  app.ts                   creates the Express app (routes + error handler)
  routes/                  one router per entity (found-items.ts)
  schemas/                 zod schemas (found-item.ts)
  lib/                     prisma client, answer hashing, helpers
server/prisma/schema.prisma
docs/                      PRD, USE_CASES, ARCHITECTURE, DEMO, notes/us-XX.md
```

## Conventions
- Use the tokens in `client/src/styles/tokens.css` for colors and spacing in new shelf UI.
- REST under `/api/<entities>` – plural, lowercase, kebab-case (`/api/found-items`).
- Validation errors: HTTP 400 `{ "error": "<message>" }`. Not found: 404. Conflict (wrong state): 409.
  Use the exact messages from the field table in `docs/PRD.md` §3.
- Never return `finderContact` or `answerHash` from list/detail endpoints (PRD US-01 AC5).
- Verification answers: normalise (trim, lowercase, remove Vietnamese diacritics, collapse spaces), then hash with `crypto.scrypt` + random salt. No new dependency for this.
- TypeScript strict mode. No `any` unless a comment explains why.
- The client calls relative `/api/...` URLs; Vite proxies `/api` to the server. Never hard-code `http://localhost:3000` in the client.
- Files: kebab-case in `server/`, PascalCase for React components.

## Deploy (Vercel)
- Production: https://thatlac-fpt.vercel.app · `npx vercel deploy --prod` from the repo root.
- `scripts/vercel-build.mjs` runs only on Vercel (switches Prisma to PostgreSQL). Secrets live in Vercel env vars.
- Pages that change data check the role on the server, never only in the UI.

## Testing rules
- Never change, skip or delete tests to make them pass without asking. If a test looks wrong, stop and explain.
- Never hard-code values from test data in application code.
- Tests use `server/prisma/test.db` (E2E: `e2e.db`), never `dev.db`.
- Use role/label locators in E2E, not CSS classes.
- After generating code through a script, re-read regexes: a lost backslash (`/s+/` for `/s+/`) passed manual checks.

## Workflow rules
- Always show a plan and the list of files before writing code. Wait for approval.
- Never commit to `main`. One user story = one branch (`feat/us-XX-<short-name>`) = one PR.
- Never read, create or edit `.env`. Add new variables to `server/.env.example` instead.
- Do not add npm dependencies without asking first and explaining why.
- Only implement what is asked. List suggestions separately.
- If something in the PRD is unclear, ask instead of guessing.
- Implement one plan step at a time; save the plan and progress in `docs/notes/us-XX.md`.
- Use `git add -A` (not `commit -am`) so new files are included; check `git status` after.
- Empty query parameters mean "no filter", not "match nothing".
- For every endpoint that touches private data, ask: can another request path read or reset it? (US-03)
- Test with a separate database: `DATABASE_URL="file:./test.db"`, never delete `dev.db` data.

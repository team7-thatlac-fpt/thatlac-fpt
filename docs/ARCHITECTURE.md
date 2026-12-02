# System architecture – Thất Lạc FPT

Live: https://thatlac-fpt.vercel.app

## 1. Context
```mermaid
flowchart LR
  Guest((Guest)) --> App[Thất Lạc FPT web app]
  Member((Member)) --> App
  Admin((Admin / security office)) --> App
  App --> DB[(Database)]
```

## 2. Containers and deployment
```mermaid
flowchart LR
  B[Browser: React 19 + Vite] -- static files --> CDN[Vercel static hosting]
  B -- "/api/* (JSON, session cookie)" --> F[Serverless function: Express 5]
  F -- Prisma 6 --> PG[(Neon PostgreSQL)]
  subgraph Local and CI
    L[Express + Vite dev servers] --> S[(SQLite)]
  end
```
Local development and tests use SQLite. On Vercel, `scripts/vercel-build.mjs` switches the Prisma provider to PostgreSQL, pushes the schema, builds both workspaces and seeds demo data once.

## 3. Server modules
| Folder | Responsibility |
|---|---|
| `server/src/routes` | HTTP endpoints: auth, found-items, community (timeline, flags, activity, admin), lost-reports, stats |
| `server/src/middleware` | session user, `requireUser`, `requireAdmin`, ownership rule |
| `server/src/schemas` | zod input validation |
| `server/src/lib` | Prisma client, password and answer hashing, signed sessions, text normalisation |

## 4. Data model
```mermaid
erDiagram
  User ||--o{ FoundItem : posts
  User ||--o{ LostReport : files
  FoundItem ||--o| ItemPhoto : has
  FoundItem ||--o{ ClaimAttempt : receives
  FoundItem ||--o{ ItemFlag : "is reported by"
```

## 5. Claim sequence
```mermaid
sequenceDiagram
  actor O as Owner (guest)
  participant W as Web app
  participant A as API
  participant D as Database
  O->>W: name, contact, answer
  W->>A: POST /api/found-items/:id/claims
  A->>D: save attempt, then count earlier failures
  alt limit reached
    A-->>W: 429
  else wrong answer
    A-->>W: 403 and tries left
  else right answer
    A->>D: mark attempt successful
    A-->>W: finder name, contact, pick-up place
  end
```

## 6. Item states
```mermaid
stateDiagram-v2
  [*] --> Open: member posts
  Open --> Returned: owner or admin marks returned
  Returned --> Open: reopen
  Open --> [*]: delete
  Returned --> [*]: delete
```

## 7. Security
| Threat | Control |
|---|---|
| Guessing the answer | 3 wrong tries per contact, 15 per item per day; attempt saved before it is judged |
| Reading a finder's contact | only returned by a correct claim |
| Changing other people's posts | ownership checked on the server for every write |
| Session forgery | HMAC-signed, expiring, HttpOnly, SameSite=Lax cookie; Secure in production |
| Stored secrets | salted scrypt hashes; secrets only in environment variables |
| CSV formula injection | cells are quoted and escaped |

**Known limits:** no e-mail verification, no login rate limit, photos are stored in the database.

## 8. How ownership is verified (and what it cannot prove)
| Layer | What it checks | Weakness |
|---|---|---|
| Secret question | the claimant knows a detail not visible in the post | a weak or guessable question |
| Guess limits | 3 per contact, 15 per item per day | a lucky guess within the limit |
| Pick-up code | the person at the desk is the one who answered right | the code can be passed to someone else |
| Human check at the desk | student card, proof of purchase, unlock the device | depends on the finder or guard |
| Reports and claim history | suspicious posts and repeated wrong answers | reviewed after the fact |

The system lowers the risk of a wrong hand-over; it does **not** prove identity. For valuable items (laptop, phone, wallet with money) hand them to the security office and check a student card.

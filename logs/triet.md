# AI Engineering Log – Nguyễn Hữu Triết (Team 7)

> DRAFT prepared by Claude Code from what happened in the session of 02/12/2026.
> Triết: read the diffs, check each line is true for you, rewrite in your own words, then delete this note.

## Entry

### 2026-12-02 – US-02 Search and filter · US-03 Claim an item
- **Goal:** two Must stories, each on its own branch, planned first (`docs/notes/us-02.md`, `us-03.md`).
- **Key prompt(s):** one broad request: study the course guides and complete everything to the requirements.
  (Not the step-by-step prompting the lab asks for. Next time: one story, plan mode, one step per prompt.)
- **What the agent did:** wrote the plans, implemented them in small commits, ran browser and API checks.
- **What I checked:** _(to fill in: diff lines you read, manual test steps you repeated)_
- **What was wrong / what changed during the session:**
  - First PRD draft required `finderContact` on edit, but the API never returns it, so editing was impossible
    without retyping. Changed to "empty = keep".
  - That change then opened a hole: anyone could set a new answer and claim the item to read the contact.
    Fixed in US-03: a new answer needs the contact again.
  - `npm run db:migrate -- --name init` hung for over 10 minutes: the nested npm script dropped `--name`.
  - `npm install prisma` would pull an 8.0 release candidate (tag `latest`); pinned 6.19.3.
- **What I learned:** _(one sentence, your own)_
- **Rule added to CLAUDE.md:** "For every endpoint that touches private data, ask: can another request path read or reset it?"

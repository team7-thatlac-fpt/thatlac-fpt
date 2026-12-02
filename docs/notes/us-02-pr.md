## What & why
Implements **US-02 (search and filter found items)** from `docs/PRD.md`.

## How it was built
- Agent used: Claude Code (plan saved first in `docs/notes/us-02.md`; plan written by the agent, pair review pending)
- Plan summary: server query filters → search bar with 300 ms debounce → verify each AC. No migration, no new dependency.

## How it was tested
- [ ] `npm test` passes — no test suite yet (Session 4). `npm run typecheck` and `npm run lint` pass.
- [ ] New/updated tests: none
- [x] Manual / scripted browser checks (Edge):

| AC | How it was checked | Result |
|----|--------------------|--------|
| AC1 | 3 items, searched `vi da`, `VÍ DA`, `thu vien` | Pass |
| AC2 | category "Electronics", then "All categories" | Pass |
| AC3 | searched `zzz` | Pass |
| AC4 | empty box and spaces only | Pass |
| AC5 | 50 items: API 3 ms, UI 358 ms incl. debounce | Pass |

## Review checklist (reviewer)
- [ ] I read every changed line and understand it
- [ ] Acceptance criteria in the PRD are met
- [ ] No secrets, no debug leftovers, no unrelated changes
- [ ] Errors and edge cases are handled

## Notes / trade-offs / follow-ups
- Filtering happens in JavaScript because SQLite cannot ignore Vietnamese diacritics. Revisit with PostgreSQL in Session 9.
- The page now lists open items only; the "Show returned items" checkbox comes with US-04.

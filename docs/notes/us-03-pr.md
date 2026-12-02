## What & why
Implements **US-03 (claim an item by answering its verification question)** from `docs/PRD.md`.

## How it was built
- Agent used: Claude Code (plan saved first in `docs/notes/us-03.md`; plan written by the agent, pair review pending)
- Plan summary: `ClaimAttempt` model → claim endpoint with 3-try limit → close the "reset the answer" gap → claim panel → verify each AC.

## How it was tested
- [ ] `npm test` passes — no test suite yet (Session 4). `npm run typecheck` and `npm run lint` pass.
- [ ] New/updated tests: none
- [x] Manual / scripted checks (Edge + direct API calls):

| AC | How it was checked | Result |
|----|--------------------|--------|
| AC1 | answered ` pikachu ` for `Pikachu` | Pass |
| AC2 | answered `Doraemon`; searched page and response for the contact | Pass |
| AC3 | 3 wrong, then right answer, same contact with other casing | Pass |
| AC4 | `mau   do` for `Màu Đỏ` | Pass |
| AC5 | status set to `returned` in the DB, then claimed | Pass |

Extra: 12 parallel guesses → only 3 counted; cascade delete works.

**Run `npm install` and `npm run db:migrate` after pulling (new migration `add_claim_attempt`).**

## Review checklist (reviewer)
- [ ] I read every changed line and understand it
- [ ] Acceptance criteria in the PRD are met
- [ ] No secrets, no debug leftovers, no unrelated changes
- [ ] Errors and edge cases are handled

## Notes / trade-offs / follow-ups
- Spec change (please confirm): a new verification answer is only accepted together with a contact value.
  Without this, anyone could set their own answer and claim the item to read the finder's contact.
- The 3-try limit is per contact and can be bypassed with a new contact. Accepted until login (Session 7)?

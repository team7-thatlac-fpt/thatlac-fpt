# PRD – Thất Lạc FPT  (v1)

> Product Requirements Document for **humans and coding agents**. Short, specific, testable.
> Source: `docs/problem-statement.md`. Update this file whenever scope changes.

## 1. Goal
Help FPT University students get lost items back: finders post found items in under a minute without exposing personal data, and only the real owner, who can answer the finder's verification question, gets the finder's contact.

## 2. Users & roles
Since release 2 there are three roles: **Guest** (browse, claim, report), **Member** (post and manage own items) and **Admin**. The table below describes the tasks.

| Role | Description | What they can do |
|------|-------------|------------------|
| Finder | student or security guard who found an item | post a found item, edit/delete it, mark it as returned |
| Owner | student who lost an item | search and filter found items, claim one by answering its verification question |

## 3. User stories & acceptance criteria
Priority uses MoSCoW: **M**ust / **S**hould / **C**ould / **W**on't (this course).

### Field rules used by the stories (FoundItem)
| Field | Rule | Error message (HTTP 400 `{ "error": "..." }` and inline in the form) |
|-------|------|------|
| `title` | required, trimmed, 1–80 chars | `Title is required` / `Title must be at most 80 characters` |
| `category` | one of `card`, `wallet`, `electronics`, `keys`, `bottle`, `clothing`, `book`, `other` | `Category is invalid` |
| `description` | optional, ≤ 500 chars | `Description must be at most 500 characters` |
| `foundLocation` | required, ≤ 100 chars | `Found location is required` |
| `foundDate` | required, `YYYY-MM-DD`, not in the future | `Found date cannot be in the future` |
| `keptAt` | required, ≤ 100 chars (e.g. "Security office, Alpha building") | `Pick-up place is required` |
| `finderName` | required, ≤ 50 chars | `Finder name is required` |
| `finderContact` | required on create, ≤ 100 chars (phone, email or Zalo); never returned by list/detail, so on edit empty = keep the old contact | `Finder contact is required` |
| `verificationQuestion` | required, 5–150 chars | `Verification question is required` |
| `verificationAnswer` | required on create, 1–50 chars; **stored only as a hash**; on edit, empty = keep the old answer. A new answer is accepted only together with a contact value, so a stranger cannot reset the answer and read the old contact | `Verification answer is required` / `Enter your contact again to change the answer` |
| `claimantName`, `claimantContact`, `answer` (claim, US-03) | required; ≤ 50 / 100 / 50 chars | `Your name is required` / `Your contact is required` / `Answer is required` |

### US-01 (Must) – Post and manage found items
**As a** finder, **I want** to post, edit and delete a found item, **so that** owners can see it and the list stays correct.

Acceptance criteria:
- **AC1** – **Given** I am on the home page, **when** I fill in all required fields and submit, **then** the new item appears at the top of the list with status "Open", and `GET /api/found-items` returns it after a page reload.
- **AC2** – **Given** the title is empty or only spaces, **when** I submit, **then** I see "Title is required" under the form and no request is sent; **and** a direct `POST /api/found-items` with `"title": ""` returns 400 `{ "error": "Title is required" }`.
- **AC3** – **Given** an item exists, **when** I click Edit, change "Found location" and save, **then** the list shows the new location, and it is still there after a reload.
- **AC4** – **Given** an item exists, **when** I click Delete and confirm, **then** it disappears from the list and `GET /api/found-items/:id` returns 404 `{ "error": "Found item not found" }`.
- **AC5** – **Given** any item, **when** I call `GET /api/found-items` or `GET /api/found-items/:id`, **then** the JSON contains neither `finderContact` nor the verification answer or its hash.

### US-02 (Must) – Search and filter found items
**As an** owner, **I want** to search and filter found items, **so that** I can check in seconds whether my item was found.

Acceptance criteria:
- **AC1** – **Given** open items titled "Thẻ sinh viên K18", "Ví da đen" and "Tai nghe AirPods", **when** I type `vi da` in the search box, **then** only "Ví da đen" is shown (search ignores case and Vietnamese diacritics, and matches title, description or found location).
- **AC2** – **Given** items in several categories, **when** I choose the category "Electronics", **then** only items with category `electronics` are shown; choosing "All categories" shows every open item again.
- **AC3** – **Given** no item matches, **when** I search `zzz`, **then** I see "No items match your search" and an empty list.
- **AC4** – **Given** the search box is empty or only spaces, **when** the list loads, **then** all open items are shown (an empty query means "no filter", not "match nothing").
- **AC5** – **Given** 50 items in the database, **when** I search, **then** the filtered list is shown in under 1 s on localhost.

### US-03 (Must) – Claim an item by answering its verification question
**As an** owner, **I want** to prove the item is mine by answering the finder's question, **so that** I get the finder's contact and the finder does not hand the item to the wrong person.

Acceptance criteria:
- **AC1** – **Given** an open item with the question "What sticker is on the back?" and answer `Pikachu`, **when** I enter my name, my contact and the answer ` pikachu `, **then** I see "Correct! Contact the finder to pick it up" with the finder's name, contact and pick-up place.
- **AC2** – **Given** the same item, **when** I answer `Doraemon`, **then** I see "Wrong answer. 2 attempts left" and no finder contact is shown or sent by the API.
- **AC3** – **Given** I have answered wrongly 3 times for this item with the same contact, **when** I try again (even with the right answer), **then** the API returns 429 and I see "Too many wrong attempts for this item. Please contact the security office."
- **AC4** – **Given** the stored answer is `Màu Đỏ`, **when** I answer `mau do`, **then** it is accepted (case, extra spaces and Vietnamese diacritics are ignored).
- **AC5** – **Given** the item has status "Returned", **when** I try to claim it via the API, **then** it returns 409 `{ "error": "This item has already been returned" }` and the UI shows no Claim button.

### US-04 (Must) – Mark an item as returned
**As a** finder, **I want** to mark an item as returned after the hand-over, **so that** owners only see items that are still waiting.

Acceptance criteria:
- **AC1** – **Given** an open item, **when** I click "Mark as returned" and confirm, **then** its badge changes to "Returned" and `returnedAt` is saved.
- **AC2** – **Given** a returned item, **when** the list loads with default filters, **then** it is hidden; **when** I tick "Show returned items", **then** it is shown with the "Returned" badge.
- **AC3** – **Given** a returned item, **when** I try to mark it returned again via the API, **then** it returns 409 and nothing changes.

### US-05 (Should) – Post a "lost item" report
Owners describe what they lost; the app shows found items in the same category posted after that date.

### US-06 (Should) – Photo with automatic blur hint
Finders can attach one photo; the form warns them not to show names, student IDs or faces.

### US-07 (Could) – Statistics for the security office
Number of items posted / returned per week and per category.

### US-08 (Won't, this course) – Rewards, in-app chat
See *Out of scope*.

### Release 2 stories (built after the Must stories; they replace "no login in v1")
- **US-09 Accounts and roles** – guests browse and claim; members post and manage their own items; admins manage everything.
- **US-10 Report a post** – anyone reports a suspicious post; admins review the queue.
- **US-11 Reopen** – the owner of a post puts a returned item back on the shelf.
- **US-12 My activity** – a member sees own posts, claim results and matches.
- **US-13 Admin tools** – moderation, role management, statistics, CSV export.
US-05 (lost report), US-06 (photo) and US-07 (statistics) are built as well. Details: `docs/USE_CASES.md`.

## 4. Data model (first version)
| Entity | Key fields | Relations |
|--------|-----------|-----------|
| FoundItem | id, title, category, description, foundLocation, foundDate, keptAt, finderName, finderContact, verificationQuestion, answerHash, status (`open` / `returned`), returnedAt, createdAt, updatedAt | 1–n ClaimAttempt |
| ClaimAttempt (US-03) | id, foundItemId, claimantName, claimantContact, success, createdAt | n–1 FoundItem |

## 5. Main screens / flow
One page in v1:
1. **Header** – product name and a "Post a found item" button that opens the form.
2. **Post / edit form** – fields from §3, with an example of a good verification question.
3. **Search bar** – text search, category filter, "Show returned items" checkbox (US-02, US-04).
4. **List of item cards** – title, category, found location and date, pick-up place, status badge, and the buttons Claim, Edit, Delete and Mark as returned.
5. **Claim panel** – opens inside the card: name, contact and answer, then the result (US-03).

## 6. Non-functional requirements (measurable)
- The list page with 100 items renders in < 1 s on localhost.
- At 375 px width the home page has no horizontal scroll bar.
- Verification answers are stored only as a salted hash (Node `crypto.scrypt`), never in plain text and never returned by the API.
- `finderContact` is returned only by a successful claim (US-03 AC1).
- Every request body is validated on the server with zod; invalid input → 400 `{ "error": "<message>" }`.

## 7. Out of scope
- E-mail verification, password reset and login rate limiting.
- Photo upload (moved to US-06, Should).
- In-app chat, notifications (email, push, Zalo), rewards or payments.
- Mobile app; a map of the campus.
- Moderation and admin tools.

## 8. Constraints
- Stack: React + Vite + TypeScript (`client/`), Node.js + Express + TypeScript (`server/`), Prisma + SQLite locally (PostgreSQL from Session 9), zod, npm workspaces.
- Free tiers only, no paid APIs.
- About 7 weeks of part-time work for a team of 4–5.
- UI text in English for v1; Vietnamese search must work (diacritic-insensitive).

## 9. Open questions
- Without login, how do we stop strangers from deleting or "returning" items before Session 7? (A secret manage code per post is a candidate.)
- How long do returned items stay visible with "Show returned items"? 30 days?
- Can the campus security office post items they receive? Do they need a special role?
- Should the wrong-attempt limit (3) be per contact or per item overall?

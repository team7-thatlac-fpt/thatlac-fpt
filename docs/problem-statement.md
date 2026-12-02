# Problem Statement – Team 7 · Thất Lạc FPT

> M0 · Session 1 · Commit as `docs/problem-statement.md`.

## Team
Team 7. GitHub organisation: `team7-thatlac-fpt`.

| Name | GitHub | Student ID | Starting role |
|------|--------|------------|---------------|
| Nguyễn Hữu Triết | HuuTriet | DE180336 | Tech lead (team lead) |
| Mai Nguyễn Tiến Đạt | datmnt-dev | _(bổ sung)_ | _(nhóm phân vai)_ |
| Vũ Hữu Nguyên Khôi | NgyenKhoi | _(bổ sung)_ | _(nhóm phân vai)_ |
| _(bổ sung)_ | mingsensei | _(bổ sung)_ | _(nhóm phân vai)_ |

Roles to share: Product/Spec owner, Tech lead, QA/Test lead, Security & DevOps lead, Reviewer. They rotate at Session 6; with four members the Reviewer role is shared.

## 1. Who is the user?
Students at the FPT University campus who **lose or find personal items on campus**: student ID cards, wallets, earphones, chargers, keys, water bottles, umbrellas, laptops and calculators left in classrooms, the library, the canteen, the parking area or the dorm. Two sides of the same user group:
- **The finder**: a student (or a security guard) who picks up an item and wants to return it without much effort.
- **The owner**: a student who has lost something and wants to know quickly whether someone has found it.

## 2. What is their pain?
Today a lost item is announced in campus Facebook groups / confession pages or Zalo class groups:
- **Posts sink in minutes.** A "found a black wallet at Alpha building" post is buried under dozens of other posts; the owner has to scroll for days or ask again and again.
- **No search.** You cannot filter by "student card" + "library" + "this week".
- **Fake claims.** Finders post a photo of the item; anyone can message "that's mine". Finders have no easy way to check who the real owner is, so they either hand the item to the wrong person or give up and leave it at the security office, where it is not listed anywhere.
- **Personal data exposed.** Photos of student cards and wallets show names, student IDs and faces publicly.

Evidence (to be completed by the team before Session 2): count the lost & found posts on one campus group in one week, and ask 5 students how they last tried to find a lost item.

## 3. Proposed solution
A small web app where a finder posts a found item in under a minute: what it is, category, where and when it was found, and where it is kept now, **without posting identifying details**. The finder adds one **verification question** that only the real owner can answer (e.g. "What sticker is on the back?"). Owners search and filter the list. To claim an item, the owner must answer the question; only a correct answer reveals the finder's contact and the pick-up place. When the item is handed over, the finder marks it as returned so the list stays clean.

## 4. Why now / why us?
Everyone on the team has lost (or found) something on campus this year. The scope is small and testable (one main entity, a clear claim flow), so it fits 9 weeks of part-time work and leaves time for testing, security and deployment. It could continue into EXE101 as a campus service run with the security office or the student affairs office.

## 5. First guess at the main user flow
1. The finder posts a found item (title, category, place, date, where it is kept, verification question and answer).
2. The owner opens the list, searches "thẻ sinh viên" and filters by category or place.
3. The owner opens the item and answers the verification question.
4. If the answer is correct, the owner sees the finder's contact and the pick-up place.
5. After the hand-over, the finder marks the item as **Returned**.

## 6. Risks and open questions
- **Misuse of the claim flow:** guessing answers many times. → Limit wrong attempts.
- **Weak verification questions** ("What colour is it?" when the photo shows it). → Give examples of good questions in the form.
- **Personal data:** no photos of ID cards and no student IDs in public fields; the finder's contact is hidden until a correct claim.
- **No login in the first version:** anyone could edit or delete a post. Accepted for v1; login is planned for Session 7 (security).
- **Adoption:** will students check a new site instead of Facebook? Can we partner with the security office so they post items they receive?
- Open: should owners also be able to post "I lost …" reports? (Candidate *Should* story.)

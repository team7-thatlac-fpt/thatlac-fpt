# Use cases – Thất Lạc FPT

Actors are cumulative: **Guest** ⊂ **Member** ⊂ **Admin**.

```mermaid
flowchart LR
  G((Guest)) --- U1([UC-01 Browse and search])
  G --- U2([UC-02 View detail and timeline])
  G --- U3([UC-03 Claim an item])
  G --- U4([UC-04 Report a post])
  G --- U5([UC-05 Register / sign in])
  M((Member)) --- U6([UC-06 Post an item])
  M --- U7([UC-07 Edit / delete own post])
  M --- U8([UC-08 Return / reopen])
  M --- U9([UC-09 Claims and my activity])
  M --- U10([UC-10 Lost report and matches])
  A((Admin)) --- U11([UC-11 Moderate reports])
  A --- U12([UC-12 Manage roles])
  A --- U13([UC-13 Statistics and export])
```

| ID | Use case | Actor | Precondition | Main success | Exceptions |
|---|---|---|---|---|---|
| UC-01 | Browse and search | Guest | – | open items listed; search ignores case and accents | no match: "No items match your search" |
| UC-02 | Detail and timeline | Guest | item exists | photo, facts, history without claimant names | unknown item: 404 |
| UC-03 | Claim | Guest | item open | right answer shows contact and pick-up place | wrong answer 403; limit 429; returned 409 |
| UC-04 | Report a post | Guest | item exists | report enters the admin queue | empty reason 400; 5 open reports 429 |
| UC-05 | Register / sign in | Guest | – | session cookie set | duplicate e-mail 409; wrong password 401 |
| UC-06 | Post an item | Member | signed in | item on the shelf with photo and secret question | invalid field 400 |
| UC-07 | Edit / delete | Member | owns the item | changes saved / item removed | not owner 403 |
| UC-08 | Return / reopen | Member | owns the item | state changes once | already in that state 409 |
| UC-09 | Claims and activity | Member | signed in | own posts with right and wrong answers, matches | – |
| UC-10 | Lost report | Member | signed in | matching open items since the loss date | future date 400 |
| UC-11 | Moderate | Admin | open reports | dismiss or delete the post | non-admin 403 |
| UC-12 | Manage roles | Admin | – | member promoted or demoted | own role 409 |
| UC-13 | Statistics and export | Admin | – | dashboard and CSV without contacts | non-admin 403 |
| UC-14 | Confirm hand-over | Member (owner of post) | claimant has a pick-up code | code matches a right answer, item returned | wrong code 400; already returned 409 |

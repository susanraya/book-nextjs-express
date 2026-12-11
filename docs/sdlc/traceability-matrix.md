# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Self-register with email and password | US-001 | 1 | POST /auth/register, api, db, users, web | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-002 | EPIC-001 | Sign in to my account | US-002 | 1 | POST /auth/login, api, db, sessions, users, web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-003 | EPIC-001 | Sign out and end my session | US-003 | 1 | POST /auth/logout, api, sessions, web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-004 | EPIC-001 | Signed-out visitors see only the sign-in page | US-004 | 1 | GET /me, api, sessions, users, web | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-005 | EPIC-001 | Sessions expire and protect access | US-005 | 1 | GET /me, api, db, sessions | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-006 | EPIC-001 | No password-reset flow (email out of scope) | US-006 | 1 | web | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-007 | EPIC-002 | See only my own shelves and books | US-007 | 3 | GET /shelves, GET /shelves/:shelfId/books, api, books, db, shelves | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-008 | EPIC-002 | Other users' shelves and books return 'not found' | US-008 | 3 | DELETE /books/:bookId, DELETE /shelves/:shelfId, GET /shelves/:shelfId/books, PATCH /books/:bookId, POST /shelves/:shelfId/books, api, books, shelves | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-009 | EPIC-003 | Create a shelf | US-009 | 1 | GET /shelves, POST /shelves, api, db, shelves, web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-010 | EPIC-003 | Enforce unique shelf names per user | US-010 | 2 | POST /shelves, api, db, shelves | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-011 | EPIC-003 | Cannot rename a shelf | US-011 | 2 | shelves, web | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-012 | EPIC-003 | Delete a shelf and its books | US-012 | 2 | DELETE /shelves/:shelfId, api, books, db, shelves, web | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-013 | EPIC-004 | Add a book to a shelf | US-013 | 2 | POST /shelves/:shelfId/books, api, books, db, web | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-014 | EPIC-004 | Enforce the per-shelf book limit | US-014 | 3 | POST /shelves/:shelfId/books, api, books, shelves | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-015 | EPIC-004 | View a shelf's books newest-first | US-015 | 3 | GET /shelves/:shelfId/books, api, books, web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-016 | EPIC-004 | Toggle a book between read and not-read | US-016 | 3 | PATCH /books/:bookId, api, books, db, web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-017 | EPIC-004 | Delete a book | US-017 | 3 | DELETE /books/:bookId, api, books, db, web | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-018 | EPIC-004 | Books cannot be edited or moved | US-018 | 3 | books, web | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
<!-- sdlc:auto:end matrix -->

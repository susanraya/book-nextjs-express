# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### PLAN-EPIC-001 · approved · source: planning:EPIC-001

Account access and authentication: email-and-password self-registration, sign-in and sign-out, with signed-out visitors seeing only the sign-in page and no password-reset flow.

Sessions are server-issued (session/JWT) and passwords are stored hashed. Assumptions: delivered as a responsive single-page web app over a REST API; passwords hashed (e.g. bcrypt/argon2); no email sending of any kind; free, personal-scale tool with no payment model and no hard deadline.

**Related:** US-001, US-002, US-003, US-004, US-005, US-006

### PLAN-EPIC-002 · approved · source: planning:EPIC-002

Private per-user collection: each signed-in user manages only their own shelves and books; another user's shelf or book is never visible and always returns 'not found'.

This isolation applies across every shelf and book action.

**Related:** US-007, US-008

### PLAN-EPIC-003 · approved · source: planning:EPIC-003

Shelf management: create and delete shelves with unique, fixed, ≤100-character names; deleting cascades to books with a confirmation prompt; each shelf capped at a configurable MAX_BOOKS_PER_SHELF.

Assumptions: shelves cannot be renamed after creation; all data is stored in PostgreSQL.

**Related:** US-009, US-010, US-011, US-012

### PLAN-EPIC-004 · approved · source: planning:EPIC-004

Book management: add books with required title/author, view a shelf's books newest-first with read status, toggle read status, and delete a book; shelves cap at MAX_BOOKS_PER_SHELF and report when full.

Assumptions: title and author each capped at ~255 characters; books cannot be edited or moved between shelves once added; deletes are immediate with a confirmation prompt and no undo.

**Related:** US-013, US-014, US-015, US-016, US-017, US-018
<!-- sdlc:auto:end narrative -->

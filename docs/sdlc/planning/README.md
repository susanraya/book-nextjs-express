# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Covers email/password self-registration, sign-in, sign-out, and session expiry, with signed-out visitors restricted to the sign-in page. Passwords are stored hashed; no password-reset/email flow is in scope.

Epic goal: email-and-password self-registration, sign-in and sign-out for a personal bookshelf app; signed-out visitors see only the sign-in page; sessions are server-issued (session/JWT); passwords stored hashed; no password-reset flow because email is out of scope. Stated assumptions: delivered as a responsive single-page web app over a REST API; passwords hashed (e.g. bcrypt/argon2); no email sending of any kind; free, personal-scale tool with no payment model and no hard deadline.

**Related:** US-001, US-002, US-003, US-004, US-005, US-006

### EPIC-002 · approved · source: planning:EPIC-002

Each signed-in user's view and actions are scoped strictly to their own shelves and books; any attempt to reach another user's data returns 'not found' with no change performed.

Epic goal: enforce private per-user collections -- another user's shelf or book must never be visible and must return 'not found', across every shelf and book action (view, add, toggle, delete).

**Related:** US-007, US-008

### EPIC-003 · approved · source: planning:EPIC-003

Users create and delete shelves; names are capped at 100 characters and unique per user (duplicate returns 'name is taken'); deletion cascades to a shelf's books behind a confirmation prompt with no undo; shelves cannot be renamed.

Epic goal: shelf management -- create and delete shelves; name uniqueness enforced per user with a 'name is taken' message on duplicates; cascading delete of a shelf's books, guarded by confirmation, no undo. Each shelf capped at MAX_BOOKS_PER_SHELF (configurable, default 50). Stated assumptions: shelves cannot be renamed after creation; all data stored in PostgreSQL.

**Related:** US-009, US-010, US-011, US-012

### EPIC-004 · approved · source: planning:EPIC-004

Users add books (required title and author) to shelves, view a shelf's books newest-first with read status, toggle read/not-read, and delete books; each shelf is capped at MAX_BOOKS_PER_SHELF and reports when full.

Epic goal: book management -- add books with required title/author; view newest-first with title, author, read status; toggle read status; delete books; enforce configurable per-shelf cap (default 50) and report when full. Stated assumptions: title/author capped at ~255 characters each; books cannot be edited or moved between shelves once added; deletes are immediate with a confirmation prompt and no undo.

**Related:** US-013, US-014, US-015, US-016, US-017, US-018

### SPRINT-1 · approved · source: planning:Sprint 1

Sprint 1 (capacity 30) stands up account access: registration, login, logout, session expiry, and route/API protection for signed-out visitors.

Plan v1 (approved). Goal: 'Stand up accounts: registration, login, logout, session expiry, and route/API protection for signed-out visitors.' Capacity: 30. Related stories inferred from this goal text: US-001 (register), US-002 (sign in), US-003 (sign out), US-004 (signed-out visitors restricted), US-005 (session expiry) -- all under EPIC-001. Note: the input's plan-item list gives points and role per story (e.g. US-001 points=5 role=backend-agent, US-004 points=5 role=frontend-agent, US-005 points=3 role=backend-agent) but does not explicitly tag each item to a sprint number; this sprint's scope is inferred from its goal description rather than stated directly. US-006 (no password-reset) is part of EPIC-001 but is not named in this sprint's goal, so its sprint assignment is unclear from the input.

**Related:** US-001, US-002, US-003, US-004, US-005

### SPRINT-2 · approved · source: planning:Sprint 2

Sprint 2 (capacity 30) delivers shelf creation with unique-name enforcement and cascade-delete with confirmation, and begins book management with add-a-book.

Plan v1 (approved). Goal: 'Shelves: create, enforce unique names, cascade-delete with confirmation; start books with add-a-book.' Capacity: 30. Related stories inferred from this goal text: US-009 (create a shelf), US-010 (enforce unique shelf names), US-012 (delete a shelf and its books) from EPIC-003, and US-013 (add a book to a shelf) from EPIC-004. Note: as with Sprint 1, the input does not explicitly map plan items to this sprint number; the mapping above is inferred from the goal wording. US-011 (cannot rename a shelf) belongs to EPIC-003 but is not named in this sprint's goal, so its sprint assignment is unclear from the input. Points/roles per the plan-item list: US-009 points=5 role=backend-agent, US-010 points=2 role=backend-agent, US-012 points=5 role=backend-agent, US-013 points=5 role=backend-agent.

**Related:** US-009, US-010, US-012, US-013
<!-- sdlc:auto:end narrative -->

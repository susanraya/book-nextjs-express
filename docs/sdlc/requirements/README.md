# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-STACK · approved · source: requirements:technology-stack

Product owner approved an exact technology stack; no substitutions are allowed.

Backend: Express 5. Frontend: Next.js 15. Database: PostgreSQL 16 -- data is users/shelves/books in clear relationships, and the DB enforces unique shelf name per user and cascading delete of a shelf's books without extra app code. Cloud: AWS -- a personal-scale app with one web frontend, one API and one PostgreSQL database runs on the smallest footprint AWS offers; its managed PostgreSQL service avoids self-hosting the DB; costs stay low with modest usage and no thousands-of-users requirement; AWS is the available platform target.

### REQ-SERVICES · approved · source: requirements:capabilities-in-scope

The product's core services: self-service account access, a private per-user shelf-and-book collection with validation limits, and supporting platform qualities.

Capabilities in scope: email-and-password self-registration, sign-in and sign-out; sign-in page as the only view for signed-out visitors; per-user private collection (others' shelves/books return 'not found'); create a shelf with a name up to 100 characters; unique-per-user shelf names with 'name is taken' on duplicates; add a book to a shelf with required title and author; view a shelf's books newest-first with title, author and read status; toggle a book between read and not-read; delete a book; delete a shelf, cascading to its books; configurable per-shelf book limit (default 50) with a 'shelf is full' message; responsive single-page web app over a REST API; server-issued session/JWT sign-in with hashed passwords; title and author capped at ~255 characters; destructive deletes guarded by a confirmation prompt with no undo or trash; no password-reset flow.

### REQ-SCOPE · approved · source: requirements:scope

Delivery is scoped as lightweight; email, file uploads, payments, shelf renaming, and book editing/moving are explicitly excluded from this version.

Delivery scope: lightweight (requirements version 1). Out of scope -- not designed or built: email sending (including password-reset or verification emails); file uploads (e.g. book cover images); payments, billing and subscription plans; renaming a shelf after creation; editing a book's title or author after it is added, and moving a book between shelves. In-scope capabilities are covered in REQ-SERVICES and the feature-group entries below.

### REQ-FEAT-SIGNIN · approved · source: requirements:functional:sign-in-accounts

Covers self-registration, sign-in/out, sign-in-only access for visitors, session expiry, and the deliberate absence of password reset.

- Create an account: a signed-out visitor can self-register with email and password. Registration is rejected with a message if the email is already in use, or with a validation message if the email is missing/malformed or the password is empty; no account is created in those cases.
- Sign in: a registered user signs in with email and password; on success they are issued a session and taken to their shelves.
- Sign out: a signed-in user can sign out, ending their session and returning them to the sign-in page.
- Only sign-in page for visitors: a signed-out visitor is shown only the sign-in page; opening the app or requesting any protected view returns no shelf or book data.
- Time-limited sessions: once a session passes its expiry the user is treated as signed out and must sign in again.
- No forgot-password option: the sign-in page offers no password-reset or recovery flow in this version.

### REQ-FEAT-COLLECTION · approved · source: requirements:functional:my-collection

Each user's view is scoped strictly to their own data; other users' items are treated as not found.

- See only my own shelves and books: a signed-in user's view lists only the shelves and books they created; no other user's shelves or books appear.
- Other users' items return not found: any attempt to view, add to, toggle, or delete a shelf or book belonging to another user returns 'not found' and performs no change.

### REQ-FEAT-SHELVES · approved · source: requirements:functional:shelves

Users create shelves with unique, fixed names and can delete a shelf along with all its books after confirming.

- Create a shelf: a non-empty name up to 100 characters is required; it then appears in the user's shelf list. Empty or over-length names are rejected with a validation message.
- Unique shelf names per user: a second shelf with a name the user already uses is rejected with 'name is taken'; the same name may be used by a different user.
- No renaming shelves: a shelf name is fixed once created; no edit/rename option is offered.
- Delete a shelf and its books: deletion after confirmation permanently removes the shelf and all its books; cancelling leaves the shelf and its books unchanged.

### REQ-FEAT-BOOKS · approved · source: requirements:functional:books

Users add, view, toggle read-status, and delete books on their own shelves, subject to required fields and a per-shelf limit; editing/moving is not offered.

- Add a book to a shelf: requires a title and author, each up to 255 characters; the book is added as not-read. A missing or over-length title/author is rejected with a validation message and nothing is added.
- Enforce per-shelf book limit: when a shelf already holds the configured maximum (default 50), adding another book is refused and the app reports the shelf is full.
- View a shelf's books newest-first: lists title, author and read/not-read status; an empty shelf shows an empty list without error.
- Toggle read status: a signed-in user can toggle a book between read and not-read; the new status is shown.
- Delete a book: deletion after confirmation permanently removes it from the shelf; cancelling leaves the book unchanged.
- No editing or moving books: a book's title and author are fixed once added and it stays on its shelf; no edit or move option is offered.

### NFR-001 · approved · source: requirements:NFR-001

Privacy: users can see and change only their own collection.

[privacy] Every signed-in user can see and change only the shelves and books they created; any request for a shelf or book belonging to another user returns 'not found' and makes no change.

### NFR-002 · approved · source: requirements:NFR-002

Security: passwords are stored only as hashes, never in plaintext.

[security] Passwords are stored only in hashed form; no plaintext password is kept anywhere, so an administrator inspecting stored data sees only hashes.

### NFR-003 · approved · source: requirements:NFR-003

Security: sessions end on sign-out or expiry, and signed-out visitors cannot reach protected data.

[security] Signing out ends the session; an expired session is treated as signed out; a signed-out visitor cannot reach any protected page or data and is shown the sign-in page.

### NFR-004 · approved · source: requirements:NFR-004

Security: failed sign-in shows a single generic message that does not reveal which field was wrong.

[security] A failed sign-in shows a generic 'invalid email or password' message that does not reveal which of the two fields was wrong.

### NFR-005 · approved · source: requirements:NFR-005

Usability: delivered as a responsive single-page web app usable across common screen sizes.

[usability] The app is delivered as a responsive single-page web application that remains usable across common screen sizes.

### NFR-006 · approved · source: requirements:NFR-006

Usability: destructive deletes require confirmation to avoid accidental loss.

[usability] Deleting a shelf or a book requires the user to confirm at a prompt before the deletion takes place, so items are not removed by accident.

### NFR-007 · approved · source: requirements:NFR-007

Maintainability: the per-shelf book limit is a configurable setting, not hard-coded.

[maintainability] The maximum number of books per shelf is a configurable setting (default 50) that an administrator can change; the enforced limit reflects the configured value rather than a hard-coded number. Target: default 50 books per shelf, configurable.

### NFR-008 · approved · source: requirements:NFR-008

Usability (accepted risk): deletes are immediate and permanent, with no undo or trash.

[usability] (accepted risk) Deleting a shelf or a book is immediate and permanent; there is deliberately no undo, trash, or soft-delete to restore a deleted item.

### NFR-009 · approved · source: requirements:NFR-009

Availability (accepted risk): no password reset exists because email is out of scope.

[availability] (accepted risk) Because email sending is out of scope, the app deliberately offers no self-service password reset or account-recovery flow, so a user who forgets their password cannot regain access to that account.

### NFR-010 · approved · source: requirements:NFR-010

Scalability (accepted risk): built for modest personal-scale usage, not thousands of concurrent users.

[scalability] (accepted risk) The app is intended for modest personal-scale use by individuals managing their own collections and is not built to handle thousands of concurrent users.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-12-11

**Capabilities in scope:** Email-and-password self-registration, sign-in and sign-out, Sign-in page as the only view for signed-out visitors, Per-user private collection (others' shelves and books return 'not found'), Create a shelf with a name up to 100 characters, Unique-per-user shelf names with 'name is taken' on duplicates, Add a book to a shelf with required title and author, View a shelf's books newest-first showing title, author and read status, Toggle a book between read and not-read, Delete a book, Delete a shelf, cascading to remove its books, Configurable per-shelf book limit (default 50) with a 'shelf is full' message, Responsive single-page web app over a REST API, Server-issued session/JWT sign-in with hashed passwords, Title and author capped at ~255 characters, Destructive deletes guarded by a confirmation prompt, with no undo or trash, No password-reset flow (email is out of scope)

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | Express | — |
| cloud | AWS | A personal-scale app with a web frontend, one API and one PostgreSQL database runs on the smallest footprint AWS offers, and its managed PostgreSQL service means you are not maintaining the database host yourself. With modest usage and no thousands-of-users requirement, costs stay low. AWS is the available platform target, so this is the fit. |
| database | PostgreSQL | You stated plainly that all data lives in PostgreSQL, and the data is a natural fit for it: users, shelves and books in clear relationships, with rules it enforces for you — a shelf name unique per user, and deleting a shelf cascading to its books. These are exactly the guarantees a relational database gives without extra code. |
| frontend | Next.js | — |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Account Access and Authentication

Email-and-password self-registration, sign-in and sign-out for a personal bookshelf app. Signed-out visitors see only the sign-in page. Sessions are server-issued (session/JWT) and passwords are stored hashed. There is no password-reset flow because email is out of scope. Assumption: delivered as a responsive single-page web app over a REST API; passwords stored hashed (e.g. bcrypt/argon2); no email sending of any kind. Assumption: this is a free, personal-scale tool with no payment model and no hard deadline.

### US-001: Self-register with email and password

**Priority:** critical

> As a new visitor, I want to create an account using my email address and a password, so that I can start managing my own private bookshelf.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am on the sign-in page as a signed-out visitor | I submit a valid, not-yet-registered email and a password | my account is created, my password is stored only in hashed form, and I am signed in |
| AC-002 | I am registering | I submit an email that is already registered | registration is rejected with a message that the email is already in use and no duplicate account is created |
| AC-003 | I am registering | I submit a missing or malformed email, or leave the password empty | registration is rejected with a validation message and no account is created |

### US-002: Sign in to my account

**Priority:** critical

> As a registered user, I want to sign in with my email and password, so that I can access my shelves and books.

| ID | Given | When | Then |
|---|---|---|---|
| AC-004 | I am a registered user on the sign-in page | I submit my correct email and password | I am signed in, issued a session, and taken to my shelves |
| AC-005 | I am on the sign-in page | I submit an email/password combination that does not match a stored (hashed) password | sign-in is rejected with a generic 'invalid email or password' message that does not reveal which field was wrong |

### US-003: Sign out and end my session

**Priority:** high

> As a signed-in user, I want to sign out, so that my session ends and no one using this browser can reach my collection.

| ID | Given | When | Then |
|---|---|---|---|
| AC-006 | I am signed in | I sign out | my session is ended and I am returned to the sign-in page |
| AC-007 | I have signed out | I attempt to use my previous session to access a protected page or API endpoint | access is refused and I am treated as a signed-out visitor |

### US-004: Signed-out visitors see only the sign-in page

**Priority:** high

> As a signed-out visitor, I want to be shown only the sign-in page, so that no collection data is exposed before I authenticate.

| ID | Given | When | Then |
|---|---|---|---|
| AC-008 | I am not signed in | I open the app or request any protected view or API endpoint | I am shown or redirected to the sign-in page and no shelf or book data is returned |

### US-005: Sessions expire and protect access

**Priority:** medium

> As a user, I want my sign-in session to be time-limited and verifiable, so that an unattended or old session cannot be used indefinitely.

| ID | Given | When | Then |
|---|---|---|---|
| AC-009 | I signed in earlier | my session has passed its expiry | I am treated as signed out and must sign in again to reach my collection |
| AC-010 | the system stores credentials | an administrator inspects the stored password data | only hashed passwords are present and no plaintext password is stored anywhere |

### US-006: No password-reset flow (email out of scope)

**Priority:** low

> As a user, I want to understand that there is no self-service password reset, so that I have correct expectations about account recovery.

| ID | Given | When | Then |
|---|---|---|---|
| AC-011 | email sending is out of scope for this version | I look for a 'forgot password' option on the sign-in page | no password-reset or recovery-email flow is offered, consistent with the assumption that email is excluded |

## EPIC-002: Private Per-User Collection

Each signed-in user manages only their own shelves and books. Another user's shelf or book must never be visible and must return 'not found'. This isolation applies across every shelf and book action.

### US-007: See only my own shelves and books

**Priority:** critical

> As a signed-in user, I want my view to contain only my own shelves and books, so that my collection stays private.

| ID | Given | When | Then |
|---|---|---|---|
| AC-012 | I am signed in and other users also have shelves and books | I view my shelves | only shelves I created are listed and no other user's shelves appear |

### US-008: Other users' shelves and books return 'not found'

**Priority:** critical

> As a signed-in user, I want any attempt to reach a shelf or book that is not mine to return 'not found', so that the app never reveals or lets me change another user's data.

| ID | Given | When | Then |
|---|---|---|---|
| AC-013 | a shelf belongs to a different user | I request, view, add to, or delete that shelf by its identifier | the app responds 'not found' and performs no change |
| AC-014 | a book belongs to a different user | I request, toggle, or delete that book by its identifier | the app responds 'not found' and performs no change |

## EPIC-003: Shelf Management

Users create and delete shelves. Shelf names are at most 100 characters and must be unique per user; a duplicate returns 'name is taken'. Deleting a shelf cascades to remove its books and is guarded by a confirmation prompt with no undo. Each shelf holds at most MAX_BOOKS_PER_SHELF books (configurable, default 50). Assumption: shelves cannot be renamed after creation. Assumption: all data is stored in PostgreSQL.

### US-009: Create a shelf

**Priority:** critical

> As a signed-in user, I want to create a shelf with a name, so that I can organise my books.

| ID | Given | When | Then |
|---|---|---|---|
| AC-015 | I am signed in | I create a shelf with a non-empty name of 100 characters or fewer that I do not already use | the shelf is created and appears in my list of shelves |
| AC-016 | I am creating a shelf | I submit an empty name or a name longer than 100 characters | creation is rejected with a validation message and no shelf is created |

### US-010: Enforce unique shelf names per user

**Priority:** high

> As a signed-in user, I want to be told when a shelf name I already use is taken, so that I do not create duplicate shelves.

| ID | Given | When | Then |
|---|---|---|---|
| AC-017 | I already have a shelf named with a given name | I try to create another shelf with that same name | creation is rejected with a 'name is taken' message |
| AC-018 | another user has a shelf with a given name | I create a shelf with that same name | my shelf is created successfully because names are unique only per user |

### US-011: Cannot rename a shelf

**Priority:** low

> As a signed-in user, I want to understand that shelf names are fixed once created, so that I know to delete and recreate if I need a different name.

| ID | Given | When | Then |
|---|---|---|---|
| AC-019 | renaming is out of scope for this version | I view a shelf I created | no option to edit or rename the shelf name is offered, consistent with the assumption that shelves cannot be renamed |

### US-012: Delete a shelf and its books

**Priority:** high

> As a signed-in user, I want to delete a shelf, removing the books on it, so that I can discard collections I no longer want.

| ID | Given | When | Then |
|---|---|---|---|
| AC-020 | I own a shelf that contains books | I confirm deletion of that shelf at the confirmation prompt | the shelf and all its books are permanently removed and no longer appear in my collection |
| AC-021 | I start to delete a shelf | I cancel at the confirmation prompt | the shelf and its books are left unchanged |
| AC-022 | a shelf has been deleted | I look for an undo or trash to restore it | none is available because deletes are immediate with no undo or soft-delete |

## EPIC-004: Book Management

Users add books to their shelves with required title and author, view a shelf's books newest-first showing title, author and read status, toggle a book between read and not-read, and delete a book. Each shelf is capped at MAX_BOOKS_PER_SHELF (configurable, default 50) and reports when full. Assumption: title and author are each capped at ~255 characters. Assumption: books cannot be edited or moved between shelves once added; deletes are immediate with a confirmation prompt and no undo.

### US-013: Add a book to a shelf

**Priority:** critical

> As a signed-in user, I want to add a book with a title and author to one of my shelves, so that I can record books in my collection.

| ID | Given | When | Then |
|---|---|---|---|
| AC-023 | I own a shelf that is not full | I add a book providing both a title and an author, each 255 characters or fewer | the book is added to that shelf as not-read and appears in the shelf's book list |
| AC-024 | I am adding a book | I leave the title or the author empty | the book is rejected with a validation message and nothing is added |
| AC-025 | I am adding a book | the title or author exceeds 255 characters | the book is rejected with a validation message, consistent with the assumed ~255-character cap |

### US-014: Enforce the per-shelf book limit

**Priority:** high

> As a signed-in user, I want to be told when a shelf is full, so that I understand why I cannot add more books to it.

| ID | Given | When | Then |
|---|---|---|---|
| AC-026 | a shelf already holds MAX_BOOKS_PER_SHELF books (default 50) | I try to add another book to it | the book is not added and the app reports that the shelf is full |
| AC-027 | MAX_BOOKS_PER_SHELF is a configurable setting | an administrator changes its value | the fullness limit applied to shelves reflects the configured value rather than a hard-coded 50 |

### US-015: View a shelf's books newest-first

**Priority:** critical

> As a signed-in user, I want to see the books on a shelf newest-first with title, author and read status, so that I can review my collection.

| ID | Given | When | Then |
|---|---|---|---|
| AC-028 | I own a shelf with several books added at different times | I view that shelf's books | the books are listed newest-first, each showing its title, author and whether it is read or not-read |
| AC-029 | I own a shelf with no books | I view that shelf's books | an empty list is shown without error |

### US-016: Toggle a book between read and not-read

**Priority:** high

> As a signed-in user, I want to mark a book as read or as not-read again, so that I can track my reading progress.

| ID | Given | When | Then |
|---|---|---|---|
| AC-030 | a book of mine is marked not-read | I toggle its read status | it becomes marked as read and the new status is shown |
| AC-031 | a book of mine is marked read | I toggle its read status | it becomes marked as not-read and the new status is shown |

### US-017: Delete a book

**Priority:** high

> As a signed-in user, I want to delete a book from a shelf, so that I can remove books I no longer want to track.

| ID | Given | When | Then |
|---|---|---|---|
| AC-032 | I own a book on a shelf | I confirm deletion at the confirmation prompt | the book is permanently removed and no longer appears on the shelf |
| AC-033 | I start to delete a book | I cancel at the confirmation prompt | the book remains unchanged on the shelf |
| AC-034 | a book has been deleted | I look for an undo or trash to restore it | none is available because deletes are immediate with no undo or soft-delete |

### US-018: Books cannot be edited or moved

**Priority:** low

> As a signed-in user, I want to understand that a book's title and author are fixed and it stays on its shelf, so that I know to delete and re-add if I made a mistake.

| ID | Given | When | Then |
|---|---|---|---|
| AC-035 | editing and moving books are out of scope for this version | I view a book I added | no option to edit its title/author or move it to another shelf is offered, consistent with the stated assumptions |
<!-- sdlc:auto:end epics -->

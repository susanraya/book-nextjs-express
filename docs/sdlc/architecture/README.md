# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-SUMMARY · approved · source: architecture:summary

Responsive Next.js 15 SPA over a REST API on Express 5, all data in PostgreSQL 16, deployed on a small AWS footprint; opaque bearer session tokens, per-user data isolation, unique-per-user shelf names, cascading shelf delete, and a configurable per-shelf book cap.

Users self-register with email and password (bcrypt-hashed), sign in to receive an opaque server-side session token returned in the response body and sent as Authorization: Bearer on every call, and sign out to revoke it. Each user manages only their own shelves and books; any shelf or book belonging to another user returns 'not found'. Shelf names are unique per user (DB constraint), deleting a shelf cascades to its books, and each shelf is capped at a configurable MAX_BOOKS_PER_SHELF (default 50). No email, payments, or file uploads are in scope. Version 1, status approved.

**Related:** REQ-STACK

### ARCH-COMPONENT-WEB · approved · source: architecture:component:web

Next.js 15 responsive SPA that renders sign-in/registration and shelves/books views and handles delete confirmations.

Bookshelf Web App (Next.js 15): renders the sign-in/registration page for signed-out visitors and the shelves/books views for signed-in users; stores the opaque session token and sends it as Authorization: Bearer on every API call; shows confirmation prompts before destructive deletes. Reads the API base URL from NEXT_PUBLIC_API_BASE_URL.

**Related:** ARCH-COMPONENT-API, NFR-005, NFR-006

### ARCH-COMPONENT-API · approved · source: architecture:component:api

Express 5 REST API handling registration, sign-in/out, session verification, ownership checks, and shelf/book CRUD with validation.

Bookshelf REST API (Express 5): handles registration, sign-in/sign-out, session verification, per-user ownership checks, shelf and book CRUD, unique-name and book-limit enforcement, and validation. Hashes passwords and issues/revokes opaque session tokens.

**Related:** ARCH-COMPONENT-WEB, ARCH-COMPONENT-DB, NFR-001, NFR-002, NFR-003, NFR-004, NFR-007

### ARCH-COMPONENT-DB · approved · source: architecture:component:db

PostgreSQL 16 stores users, sessions, shelves and books, and enforces uniqueness and cascading deletes via constraints.

PostgreSQL Database (PostgreSQL 16): stores users, server-side sessions, shelves and books; enforces unique-per-user shelf names and cascading delete of a shelf's books via constraints.

**Related:** ARCH-COMPONENT-API, NFR-007

### ARCH-PATH-SIGNIN · approved · source: architecture:critical-path:sign-in

Sign-in verifies the bcrypt hash, creates a session row with an opaque token and expiry, and returns the token; failures give one generic message.

User submits email and password; the API verifies the bcrypt hash, creates a session row with an opaque token and expiry, and returns the token in the response body. A wrong email or password returns a single generic message (NFR-004). The frontend stores the token and sends it as Authorization: Bearer thereafter.

**Related:** NFR-004

### ARCH-PATH-OWNERSHIP · approved · source: architecture:critical-path:authenticated-request

Every protected endpoint checks the bearer token against a non-expired session and scopes queries to that user; other users' items return 404.

Every protected endpoint validates the Bearer token against a non-expired session, resolves the user, and scopes all shelf/book queries to that user. A shelf or book owned by someone else returns 404 'not found' (NFR-001).

**Related:** NFR-001

### ARCH-PATH-ADD-BOOK · approved · source: architecture:critical-path:add-book

Adding a book validates input, confirms shelf ownership, checks the book count against MAX_BOOKS_PER_SHELF, and either inserts or reports the shelf full.

User adds a book with required title and author (each up to 255 chars). The API validates input, confirms the shelf belongs to the user, checks the current count against MAX_BOOKS_PER_SHELF, and either inserts a not-read book or returns 'shelf is full'.

**Related:** US-013, US-014

### ARCH-PATH-CREATE-SHELF · approved · source: architecture:critical-path:create-shelf

Creating a shelf validates name length and relies on a unique (user_id, name) constraint to reject duplicates.

User creates a shelf with a name up to 100 chars. The API validates length, inserts the shelf, and relies on the unique (user_id, name) constraint to reject duplicates with 'name is taken'.

**Related:** US-009, US-010

### ARCH-ENTITIES · approved · source: architecture:entities

Four tables: users, sessions, shelves, books, linked by foreign keys.

- users: id, email, password_hash, created_at
- sessions: token, user_id, expires_at, created_at
- shelves: id, user_id, name, created_at
- books: id, shelf_id, title, author, is_read, created_at

**Related:** ARCH-COMPONENT-DB

### ARCH-ENDPOINTS-AUTH · approved · source: architecture:endpoints:auth

Auth endpoints: register, login, logout, and session check.

- POST /auth/register: self-register with email/password; rejects already-used email, validates email format and non-empty password; on success creates the account (hashed password) and issues a session.
- POST /auth/login: sign in with email/password; returns an opaque session token on success; wrong credentials return a single generic message.
- POST /auth/logout: revokes the current session token server-side.
- GET /me: returns the signed-in user; confirms a valid session and gates the SPA.

**Related:** ARCH-COMPONENT-API

### ARCH-ENDPOINTS-SHELVES · approved · source: architecture:endpoints:shelves

Shelf endpoints: list, create, and delete (cascading), all scoped to the owning user.

- GET /shelves: list the signed-in user's own shelves only.
- POST /shelves: create a shelf with a non-empty name up to 100 characters, unique per user.
- DELETE /shelves/:shelfId: delete one of the user's shelves, cascading to its books; a shelf not owned by the user returns 'not found'. UI handles the confirmation prompt.

**Related:** ARCH-COMPONENT-API

### ARCH-ENDPOINTS-BOOKS · approved · source: architecture:endpoints:books

Book endpoints: list newest-first, add with limit enforcement, toggle read status, and delete.

- GET /shelves/:shelfId/books: list the books on one of the user's shelves, newest-first, each with title, author and read status; empty shelf returns an empty list; unowned shelf returns 'not found'.
- POST /shelves/:shelfId/books: add a not-read book with required title and author (each up to 255 chars) to the user's shelf; rejects when the shelf is full per MAX_BOOKS_PER_SHELF.
- PATCH /books/:bookId: toggle a book's read status; unowned book returns 'not found'.
- DELETE /books/:bookId: delete one of the user's books permanently; unowned book returns 'not found'. UI handles the confirmation prompt.

**Related:** ARCH-COMPONENT-API

### ARCH-DEPLOY-NODES · approved · source: architecture:deployment-nodes

Three deployment nodes on AWS: SPA host, API server, and managed PostgreSQL.

- Web SPA host: Next.js 15 app (SPA) on AWS Amplify Hosting or S3+CloudFront, Node.js 20 / static+SSR edge.
- API server: Express 5 API on a single AWS App Runner service (or small EC2/ECS task), Node.js 20.
- PostgreSQL: Amazon RDS for PostgreSQL 16 (db.t4g.micro, single-AZ).

**Related:** ARCH-COMPONENT-WEB, ARCH-COMPONENT-API, ARCH-COMPONENT-DB

### ARCH-TECH-DECISIONS · approved · source: architecture:technology-decisions

Reaffirms the approved stack (Next.js 15, Express 5, PostgreSQL 16, AWS) and records the alternatives considered for each.

- Frontend: Next.js 15 (alternatives considered: Remix, Vite+React SPA) -- used as a responsive SPA storing the opaque session token as Authorization: Bearer.
- Backend: Express 5 (alternatives: NestJS, Fastify) -- hosts the REST API, session middleware, ownership scoping, and validation.
- Database: PostgreSQL 16 (alternatives: MySQL, SQLite) -- unique (user_id, name) constraint gives per-user unique shelf names; ON DELETE CASCADE cascades shelf deletes to books.
- Cloud: AWS (alternatives: Fly.io, Render) -- SPA host, Express API, and managed RDS for PostgreSQL run on the smallest AWS footprint for low cost at modest usage.

**Related:** REQ-STACK
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| web | Bookshelf Web App | Next.js 15 | Responsive single-page web app: renders the sign-in/registration page for signed-out visitors and the shelves/books views for signed-in users, stores the opaque session token and sends it as Authorization: Bearer on every API call, and shows confirmation prompts before destructive deletes. | api |
| api | Bookshelf REST API | Express 5 | Express 5 REST API handling registration, sign-in/sign-out, session verification, per-user ownership checks, shelf and book CRUD, unique-name and book-limit enforcement, and validation. Hashes passwords and issues/revokes opaque session tokens. | db |
| db | PostgreSQL Database | PostgreSQL 16 | Stores users, server-side sessions, shelves and books; enforces unique-per-user shelf names and cascading delete of a shelf's books via constraints. | — |

```mermaid
graph TD
  c_web["Bookshelf Web App"]
  c_api["Bookshelf REST API"]
  c_db["PostgreSQL Database"]
  c_web --> c_api
  c_api --> c_db
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Sign in and issue session token

User submits email and password; the API verifies the bcrypt hash, creates a session row with an opaque token and expiry, and returns the token in the response body. A wrong email or password returns a single generic message (NFR-004). The frontend stores the token and sends it as Authorization: Bearer thereafter.

- **Components:** web, api, db
- **Modules:** auth.routes, auth.service, session.repository, user.repository
- **Key functions:** login(email, password), verifyPassword(plain, hash), createSession(userId, ttl), generateOpaqueToken()

```mermaid
sequenceDiagram
  participant U as Browser (Next.js)
  participant A as Express API
  participant D as PostgreSQL
  U->>A: POST /auth/login email and password
  A->>D: SELECT user by email
  D-->>A: user with password_hash
  A->>A: bcrypt compare, fail returns generic message
  A->>D: INSERT session token and expires_at
  D-->>A: session row
  A-->>U: 200 token in body
  U->>U: store token, send Bearer on each call
```

### Authenticated request with ownership check

Every protected endpoint validates the Bearer token against a non-expired session, resolves the user, and scopes all shelf/book queries to that user. A shelf or book owned by someone else returns 404 'not found' (NFR-001).

- **Components:** web, api, db
- **Modules:** auth.middleware, shelf.service, book.service
- **Key functions:** requireSession(req), resolveUserFromToken(token), getShelfForUser(shelfId, userId), getBookForUser(bookId, userId)

```mermaid
sequenceDiagram
  participant U as Browser (Next.js)
  participant A as Express API
  participant D as PostgreSQL
  U->>A: GET /shelves/:id/books with Bearer token
  A->>D: SELECT session by token where not expired
  D-->>A: session with user_id
  A->>D: SELECT shelf by id and user_id
  alt not owned or missing
    D-->>A: no row
    A-->>U: 404 not found
  else owned
    D-->>A: shelf
    A->>D: SELECT books by shelf ordered newest-first
    D-->>A: books
    A-->>U: 200 books list
  end
```

### Add a book with limit enforcement

User adds a book with required title and author (each up to 255 chars). The API validates input, confirms the shelf belongs to the user, checks the current count against MAX_BOOKS_PER_SHELF, and either inserts a not-read book or returns 'shelf is full' (US-013, US-014).

- **Components:** web, api, db
- **Modules:** book.routes, book.service, book.repository, config
- **Key functions:** addBook(userId, shelfId, title, author), countBooksOnShelf(shelfId), getMaxBooksPerShelf()

```mermaid
sequenceDiagram
  participant U as Browser (Next.js)
  participant A as Express API
  participant D as PostgreSQL
  U->>A: POST /shelves/:id/books title and author with Bearer
  A->>A: validate title and author present and <=255
  A->>D: SELECT shelf by id and user_id
  D-->>A: shelf or none
  A->>D: SELECT count of books on shelf
  D-->>A: count
  alt count >= MAX_BOOKS_PER_SHELF
    A-->>U: 409 shelf is full
  else
    A->>D: INSERT book is_read false
    D-->>A: new book
    A-->>U: 201 book
  end
```

### Create a shelf with unique name per user

User creates a shelf with a name up to 100 chars. The API validates length, inserts the shelf, and relies on the unique (user_id, name) constraint to reject duplicates with 'name is taken' (US-009, US-010).

- **Components:** web, api, db
- **Modules:** shelf.routes, shelf.service, shelf.repository
- **Key functions:** createShelf(userId, name), isUniqueViolation(error)

```mermaid
sequenceDiagram
  participant U as Browser (Next.js)
  participant A as Express API
  participant D as PostgreSQL
  U->>A: POST /shelves name with Bearer
  A->>A: validate name non-empty and <=100
  A->>D: INSERT shelf user_id and name
  alt unique violation
    D-->>A: error 23505
    A-->>U: 409 name is taken
  else
    D-->>A: new shelf
    A-->>U: 201 shelf
  end
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web SPA host | Next.js 15 app (SPA) on AWS Amplify Hosting or S3+CloudFront | Node.js 20 / static+SSR edge | CDN-fronted, personal-scale | dev |
| API server | Express 5 API on a single AWS App Runner service (or small EC2/ECS task) | Node.js 20 | 1 instance, min footprint | dev |
| PostgreSQL | Amazon RDS for PostgreSQL 16 (db.t4g.micro, single-AZ) | PostgreSQL 16 | single instance, managed | dev |

| Source | Target | Protocol |
|---|---|---|
| Web SPA host | API server | HTTPS |
| API server | PostgreSQL | TLS (PostgreSQL wire protocol) |

```mermaid
graph LR
  n_Web_SPA_host["Web SPA host<br/>Next.js 15 app (SPA) on AWS Amplify Hosting or S3+CloudFront"]
  n_API_server["API server<br/>Express 5 API on a single AWS App Runner service (or small EC2/ECS task)"]
  n_PostgreSQL["PostgreSQL<br/>Amazon RDS for PostgreSQL 16 (db.t4g.micro, single-AZ)"]
  n_Web_SPA_host -->|"HTTPS"| n_API_server
  n_API_server -->|"TLS (PostgreSQL wire protocol)"| n_PostgreSQL
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | Next.js 15 | [ADR-0001](adr/frontend.md) |
| Backend | Express 5 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->

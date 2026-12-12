# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | — | `backend/src/routes/api.ts:59` | — |
| POST | /auth/logout | — | `backend/src/routes/api.ts:97` | — |
| POST | /auth/register | — | `backend/src/routes/auth.ts:43` | — |
| DELETE | /books/{bookId} | — | `backend/src/routes/api.ts:237` | — |
| PATCH | /books/{bookId} | — | `backend/src/routes/api.ts:224` | — |
| GET | /health | — | `backend/src/app.ts:31` | Liveness probe, and the only handler here that is not a stub. |
| GET | /me | — | `backend/src/routes/api.ts:127` | — |
| GET | /shelves | — | `backend/src/routes/shelves.ts:38` | — |
| POST | /shelves | — | `backend/src/routes/shelves.ts:77` | — |
| DELETE | /shelves/{shelfId} | — | `backend/src/routes/api.ts:147` | — |
| GET | /shelves/{shelfId}/books | — | `backend/src/routes/api.ts:160` | — |
| POST | /shelves/{shelfId}/books | — | `backend/src/routes/api.ts:186` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /books/:bookId
- DELETE /shelves/:shelfId
- GET /shelves/:shelfId/books
- PATCH /books/:bookId
- POST /shelves/:shelfId/books

**Code only:**

- DELETE /books/{bookId}
- DELETE /shelves/{shelfId}
- GET /shelves/{shelfId}/books
- PATCH /books/{bookId}
- POST /shelves/{shelfId}/books
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `2671e1f`
<!-- sdlc:auto:end source -->

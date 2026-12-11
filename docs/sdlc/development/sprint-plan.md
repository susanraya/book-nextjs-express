# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

Stand up accounts: registration, login, logout, session expiry, and route/API protection for signed-out visitors.

Capacity: 30 points · Committed: 24

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Self-register with email and password | 5 | backend-agent | — |
| US-002 | Story | Sign in to my account | 3 | backend-agent | US-001 |
| US-003 | Story | Sign out and end my session | 2 | backend-agent | US-002 |
| US-004 | Story | Signed-out visitors see only the sign-in page | 5 | frontend-agent | US-002, US-003 |
| US-005 | Story | Sessions expire and protect access | 3 | backend-agent | US-002 |
| US-006 | Story | No password-reset flow (email out of scope) | 1 | frontend-agent | US-001 |
| US-009 | Story | Create a shelf | 5 | backend-agent | US-002 |

## Sprint 2: Sprint 2

Shelves: create, enforce unique names, cascade-delete with confirmation; start books with add-a-book.

Capacity: 30 points · Committed: 13

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-010 | Story | Enforce unique shelf names per user | 2 | backend-agent | US-009 |
| US-011 | Story | Cannot rename a shelf | 1 | frontend-agent | US-009 |
| US-012 | Story | Delete a shelf and its books | 5 | backend-agent | US-009 |
| US-013 | Story | Add a book to a shelf | 5 | backend-agent | US-009 |

## Sprint 3: Sprint 3

Finish book management (limit, listing, toggle, delete) and harden per-user data isolation across all endpoints.

Capacity: 20 points · Committed: 19

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-007 | Story | See only my own shelves and books | 3 | backend-agent | US-009, US-013 |
| US-008 | Story | Other users' shelves and books return 'not found' | 3 | backend-agent | US-009, US-012, US-013, US-016, US-017 |
| US-014 | Story | Enforce the per-shelf book limit | 3 | backend-agent | US-013 |
| US-015 | Story | View a shelf's books newest-first | 3 | frontend-agent | US-013 |
| US-016 | Story | Toggle a book between read and not-read | 3 | backend-agent | US-013 |
| US-017 | Story | Delete a book | 3 | backend-agent | US-013 |
| US-018 | Story | Books cannot be edited or moved | 1 | frontend-agent | US-013 |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->

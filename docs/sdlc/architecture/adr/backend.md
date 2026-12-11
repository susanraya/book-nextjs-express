<!-- sdlc:auto:start adr -->
# ADR-0002: Use Express 5 for Backend

Status: Accepted  
Date: 2026-12-11

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- Express 5
- NestJS
- Fastify

## Decision Outcome

Chosen option: Express 5, because Approved stack. Hosts the REST API, session middleware, ownership scoping, and validation for shelves and books.

## Consequences

Express is minimal, so validation, auth middleware and error handling are assembled explicitly rather than provided by an opinionated framework.
<!-- sdlc:auto:end adr -->
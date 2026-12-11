<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-12-11

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- MySQL
- SQLite

## Decision Outcome

Chosen option: PostgreSQL 16, because Approved stack. Holds users, sessions, shelves and books; a unique (user_id, name) constraint gives unique-per-user shelf names and an ON DELETE CASCADE foreign key cascades shelf deletes to books.

## Consequences

A relational store is ideal here; its full feature set exceeds what this personal-scale app needs, which is a non-issue.
<!-- sdlc:auto:end adr -->
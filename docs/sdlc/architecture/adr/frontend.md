<!-- sdlc:auto:start adr -->
# ADR-0001: Use Next.js 15 for Frontend

Status: Accepted  
Date: 2026-12-11

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- Next.js 15
- Remix
- Vite + React SPA

## Decision Outcome

Chosen option: Next.js 15, because Approved stack. Used as a responsive single-page web app that stores the opaque session token and sends it as Authorization: Bearer; reads the API base URL from NEXT_PUBLIC_API_BASE_URL.

## Consequences

Running Next.js primarily as a client-side SPA against a separate API means some of its server-rendering features go unused, which is acceptable for this small app.
<!-- sdlc:auto:end adr -->
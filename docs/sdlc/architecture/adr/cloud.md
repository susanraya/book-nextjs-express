<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-12-11

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- Fly.io
- Render

## Decision Outcome

Chosen option: AWS, because Approved stack. The SPA host, the Express API, and managed RDS for PostgreSQL 16 run on the smallest AWS footprint, keeping costs low for modest usage.

## Consequences

A single-instance, single-AZ setup favours low cost over high availability, consistent with the accepted personal-scale risk (NFR-010).
<!-- sdlc:auto:end adr -->
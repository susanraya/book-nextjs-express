# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web SPA host | Next.js 15 app (SPA) on AWS Amplify Hosting or S3+CloudFront | Node.js 20 / static+SSR edge | CDN-fronted, personal-scale | dev |
| API server | Express 5 API on a single AWS App Runner service (or small EC2/ECS task) | Node.js 20 | 1 instance, min footprint | dev |
| PostgreSQL | Amazon RDS for PostgreSQL 16 (db.t4g.micro, single-AZ) | PostgreSQL 16 | single instance, managed | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
**Frontend URL:** https://pac11c3cc0ff3.dshared.amplifyapp.local

**Backend URL:** https://ac11c3cc0ff3.local.awsapprunner.local

**Database:** PostgreSQL · aisdlc_ac11c3cc0ff3

**Version:** 99e521296011

**Commit:** `99e5212`

**Finished:** 2026-12-11
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
```mermaid
graph LR
  n_Web_SPA_host["Web SPA host<br/>Next.js 15 app (SPA) on AWS Amplify Hosting or S3+CloudFront"]
  n_API_server["API server<br/>Express 5 API on a single AWS App Runner service (or small EC2/ECS task)"]
  n_PostgreSQL["PostgreSQL<br/>Amazon RDS for PostgreSQL 16 (db.t4g.micro, single-AZ)"]
  n_Web_SPA_host -->|"HTTPS"| n_API_server
  n_API_server -->|"TLS (PostgreSQL wire protocol)"| n_PostgreSQL
```
<!-- sdlc:auto:end topology -->

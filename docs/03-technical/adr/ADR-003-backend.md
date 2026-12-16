# ADR-003 — Backend: Node.js LTS + TypeScript + Fastify, Kysely, shared Zod schemas

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
A JSON API with role checks on every request (BRL-01), file upload (BRL-08), spatial queries (ADR-004), an OpenAPI contract for testing (lifecycle Phase 05), and validation rules that must be identical on client and server (BRL-07, BRL-15, BRL-23).

## Options
| Option | For | Against |
|---|---|---|
| **A. Node.js 24 LTS + TypeScript + Fastify 5** | Same language as the web app → one shared package for schemas, enums and Arabic normalization; Fastify validates with schemas and generates OpenAPI; fast and small | Fewer built-in features than Django/ASP.NET (auth, admin) — we build sessions ourselves (small) |
| B. ASP.NET Core (C#) | Mature auth, EF Core, strong typing | Two languages; validation rules written twice; heavier local setup |
| C. Python FastAPI | Pydantic + automatic OpenAPI; strong GIS libraries | Two languages; rules written twice |
| D. Django + DRF | Admin, auth, ORM, migrations included | Two languages; the Django admin is not needed (Admin screens are part of the product) |

Data access: **Kysely** (typed SQL query builder, raw `sql` for PostGIS functions, built-in migrator) versus Prisma (no native PostGIS geography type → raw SQL anyway, heavier engine) and Drizzle (partial PostGIS support). 

## Decision
**A** with Kysely, `@fastify/cookie`, `@fastify/multipart`, `@fastify/helmet`, `@fastify/rate-limit`, `@fastify/swagger`, `fastify-type-provider-zod`, `pino` logs, `@node-rs/argon2` (prebuilt Argon2id), `sharp` (photo re-encoding, ADR-011). Exact patch versions are pinned in T-01 and recorded in `package-lock.json`.

## Consequences
- Node.js 24 LTS is required (the machine currently has Node 16; the run instructions state the version, and the Docker image carries it).
- One Zod schema per entity in `packages/shared` drives: API validation, the OpenAPI document, and the web forms.

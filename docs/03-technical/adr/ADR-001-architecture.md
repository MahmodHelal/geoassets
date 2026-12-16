# ADR-001 — Architecture style: modular monolith (SPA + REST API + one database)

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
Two roles, 15 features, 50 accounts and 10,000 assets initially (DEC-42), local delivery (DEC-44), about two days of build time (constitution VII), and an evaluation that asks "why" for every choice (G4, G16, G19). The app must work on phones and desktops (DEC-41) and keep every rule enforced on the server (BRL-01).

## Options
| Option | For | Against |
|---|---|---|
| **A. Modular monolith: browser SPA + one REST API process + PostgreSQL** | One deployable API, clear client/server contract (OpenAPI) that Postman and Playwright can test separately; rich map interaction in the browser | Two codebases (web, api) to build |
| B. Server-rendered MVC (pages rendered on the server, little JavaScript) | One codebase, fewer moving parts | Map interaction, nearby-warning flow and RTL switching need client code anyway; API is not a first-class, testable contract |
| C. Microservices (auth, assets, files…) | Independent scaling | Complexity with no requirement behind it (DEC-42 is small); violates constitution VII |

## Decision
**A.** One API process organised in modules (auth, users, categories, assets, dashboard, files, geo), one web app, one PostgreSQL database, one shared TypeScript package for validation rules and Arabic normalization. In delivery the API also serves the built web files, so the system runs as two containers: `app` and `db` (ADR-012).

## Consequences
- The API is the only place rules are enforced; the web app repeats validation only for fast feedback, using the same shared schemas (ADR-003).
- Modules talk through function calls, not network calls. A module may be split out later if a real need appears.

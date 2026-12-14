# API Contract Review Reference

**Status:** Reference v1 (2026-12-14). Project checklist, not a skill (DEC-08).
**Used by:** Codex (owner: writes the contract in Phase 03, implements to it in Phase 04), Claude (checks it against approved business rules), Human Owner (API tests in Phase 05).
**Standards:** [OpenAPI Specification](https://spec.openapis.org/oas/latest.html) for the contract; [OWASP API Security Top 10](https://owasp.org/API-Security/) and selected [OWASP ASVS](https://asvs.owasp.org/) requirements for security.

> The API style (REST/JSON assumed as the default to evaluate), framework and authentication method are Phase 03 ADR decisions. Nothing here selects them.

## 1. When it is used

| Phase | Use |
|---|---|
| 03 | Write `docs/03-technical/openapi.yaml` (or equivalent) from approved features; review it with this checklist before the Technical Specification gate |
| 04 | Implementation follows the contract; any change updates the contract first |
| 05 | Contract tests check the running API matches the contract; API tests cover rules and errors |

## 2. Contract checklist

**Coverage**
- [ ] Every approved F-xx that needs the server maps to at least one operation; every operation points back to an F-xx.
- [ ] No operation exists for an unapproved proposal.

**Resources and operations** (expected areas, final list from the approved features)
- [ ] Assets: list, get, create, update, delete (per Q-17), status change and history (per Q-16)
- [ ] Categories: list, create, update, delete (per Q-21)
- [ ] Users/roles, if account management is in scope (Q-06)
- [ ] Nearby-asset check (per Q-24), map/viewport query, dashboard indicators, export (per Q-30)
- [ ] Photo upload and retrieval (per Q-13)

**Schemas**
- [ ] Every request and response has a schema with types, required fields, formats and limits from the approved rules (Q-10, Q-11)
- [ ] Coordinates: explicit field names or GeoJSON, with ranges and CRS stated ([gis-engineering.md](gis-engineering.md) §2)
- [ ] Bilingual fields handled as decided (Q-12)
- [ ] Dates in ISO 8601 with time zone; display format is a UI concern (Q-14)
- [ ] IDs: who generates them and their format (Q-10)

**Behaviour**
- [ ] Validation rules mirror the business rules and are enforced on the server
- [ ] Authorization stated per operation (role × action table); enforced on the server for every object, not only per endpoint
- [ ] Pagination, sorting and filtering for lists (category, status, text, area); maximum page size
- [ ] Idempotency or duplicate-submit protection for create operations
- [ ] Concurrent edits: last-write-wins accepted, or versioning (ETag / version field) → decide
- [ ] Nearby-asset rule: same result as the UI check; self-exclusion on update

**Errors**
- [ ] One error format for all operations (e.g. RFC 9457 problem details: type, title, status, detail, field errors)
- [ ] Status codes used consistently: 400 validation, 401 not authenticated, 403 not allowed, 404 not found, 409 conflict/duplicate, 413 file too large, 415 wrong type, 422 business rule (if used), 500 never leaks internals
- [ ] Error messages usable in Arabic and English (codes the UI can translate)

**Files**
- [ ] Allowed types checked by content, not by extension; maximum size; number per asset
- [ ] Stored outside the web root or in object storage; served through an authorized path
- [ ] Image metadata (EXIF GPS) handling decided

**Security** (from OWASP API Top 10)
- [ ] Object-level authorization (a Viewer cannot change any asset; IDs cannot be guessed to read restricted data)
- [ ] No excessive data in responses (only fields the role may see; Q-37)
- [ ] Rate limits on login and write operations
- [ ] Authentication and session expiry as decided in the ADR (Q-07)
- [ ] No secrets or internal paths in responses or logs

**Versioning and documentation**
- [ ] Version in the path or header; breaking changes noted
- [ ] Examples for each operation (success and main errors)

## 3. Contract tests (Phase 05)

- Validate real responses against the contract schemas (Postman or Playwright API, final tool in Phase 03).
- For each operation: one success case, the main validation errors, the authorization matrix (each role), not found, and conflict where relevant.
- Boundary cases from the business rules (field lengths, radius, file size) per [test-engineering.md](test-engineering.md) §3.
- A failing contract test is a bug (`B-xx`) against the contract or the code, decided by the approved F-xx.

## 4. Review record

Each contract review adds a short note to the Phase 03 gate: date, contract version, operations count, checklist items failed, and the decision (fix now / accepted with reason).

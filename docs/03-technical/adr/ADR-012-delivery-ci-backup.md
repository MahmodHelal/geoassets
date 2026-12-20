# ADR-012 — Delivery with Docker Compose, CI on GitHub Actions, backup with `pg_dump` + photo folder

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
DEC-44 / NFR-12: runs and is tested locally with documented instructions; no hosting or paid service imposed. DEC-59 / NFR-13: backup, restore and retention proposed here, no RPO/RTO imposed. Lifecycle Phase 04: green CI per PR.

## Options — delivery
| Option | For | Against |
|---|---|---|
| **A. Docker Compose: `db` (PostGIS) + `app` (API serving the built web app)** | One command; same versions everywhere; Docker is installed | Docker Desktop needed on the reviewer's machine |
| B. Native installs (Node + PostgreSQL + PostGIS) | No Docker | PostGIS on Windows is error-prone; version drift |

## Options — HTTPS for phones on the local network (added 2026-12-20, F-3)
| Option | For | Against |
|---|---|---|
| **A. Caddy with `tls internal`** | Local CA and certificate created automatically by one config line; runs as one more compose service; Apache-2.0 | One more container image |
| B. nginx + mkcert | Widely known | mkcert must be installed on the host and certificates made by hand per machine |
| C. Traefik | Automatic routing | More configuration for one route; local CA still needs a separate tool |
| D. Plain HTTP on the network | Nothing to install | `Secure` cookies and phone location/camera fail; disabling protections is not allowed (DEC-88) |

## Decision
- **Run:** `docker compose up --build` → app on `http://localhost:8080` (same computer only).
- **Phones and other devices:** `docker compose --profile https up` adds **Caddy** (Apache-2.0) as an HTTPS reverse proxy with its own local certificate authority (`tls internal`) on `https://<computer-LAN-IP>:8443`; the run instructions show how to trust Caddy's root certificate on a phone. Plain HTTP over the network is not offered (session cookies are `Secure`, ADR-008; device location also needs HTTPS).
- **Phone run steps (DEC-88), written into the README by T-27:** (1) `docker compose --profile https up -d`; (2) copy the local root certificate out of the container: `docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt ./geoassets-local-root.crt`; (3) put it on the phone; Android: Settings → Security → Encryption & credentials → Install a certificate → CA certificate; iPhone: open the file, install the profile, then Settings → General → About → Certificate Trust Settings → turn on full trust for it; (4) open `https://<computer-LAN-IP>:8443`; (5) after testing, the certificate can be removed from the same screen. The certificate is generated per machine and never committed. **Not allowed** (DEC-88): browser flags that ignore certificate errors, clicking through a certificate warning, turning off `Secure` cookies, or plain HTTP on the network. Developers may run `db` in Docker and the API/web natively (`npm run dev`, Node 24 LTS).
- **CI (GitHub Actions):** on every PR — install with `npm ci`, lint, type-check, unit tests, API integration tests against a PostGIS service container, Playwright E2E (Chromium in CI; other browsers run and reported in Phase 05, DEC-58). Third-party actions pinned to a commit SHA; `permissions: contents: read`.
- **Backup (proposal):** `scripts/backup` stops the `app` service (no writes), runs `pg_dump -Fc`, copies the photo volume, writes a manifest of every `photo_key` with its SHA-256, and starts `app` again (a few seconds of downtime, acceptable for local delivery); `scripts/restore` restores both into an empty system. Proposed retention for local use: the last 7 daily copies. A restore drill is part of T-27: after restore, every `photo_key` in the database must resolve to a file with the manifest's checksum.

## Consequences
- Secrets (session secret if any) come from environment variables; `.env.example` lists names only.

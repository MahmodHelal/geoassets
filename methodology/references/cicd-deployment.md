# CI/CD and Deployment Reference

**Status:** Reference v1 (2026-12-14). Project checklist, not a skill (DEC-08).
**Used by:** Codex (owner: pipeline, build, run instructions), Claude (review), Human Owner (approves every workflow, secret, release and push).
**Phases:** 03 (decide in an ADR), 04 (pipeline added with the first code), 06 (release and handover).
**Related skills:** `gh-fix-ci` (installed; reads failing checks, fixes only after approval), `gha-security-review` and `docker-compose-patterns` (candidates, conditional — see the [skill register](../skill-selection.md#8-candidates-not-installed--each-needs-review-of-its-skillmd-and-scripts-and-the-human-owners-approval)), `release-readiness` (custom).

> **No pipeline, workflow file or deployment is created before management approves the Technical Specification** (constitution III). Hosting, containers and tooling are Phase 03 ADR decisions; this file lists what those decisions must cover.

## 1. Open inputs

| Topic | Source |
|---|---|
| Where the system will run (cloud, on-premises, inside KSA) | Q-35 |
| Data classification and protection | Q-37 |
| Login and security approach | Q-07 |
| Delivery date and how acceptance is done | Q-38, Q-41 |
| Sample data allowed | Q-40 |
| Stack, database, container use | Phase 03 ADRs |

## 2. Pipeline (planned stages)

Runs on every pull request to `main`; nothing merges with a red check.

| # | Stage | Fails the build when |
|---|---|---|
| 1 | Checkout + install (locked dependencies) | Lockfile missing or out of date |
| 2 | Lint, format check, type check | Any error |
| 3 | Unit tests | Any failure |
| 4 | Integration tests (real test database, seeded) | Any failure |
| 5 | Security: dependency audit, secret scan, static analysis if supported for the stack | High/Critical finding without a recorded exception |
| 6 | Build frontend and backend artifacts | Build error or warnings treated as errors |
| 7 | E2E smoke (Playwright) against the built app | A critical path fails |
| 8 | Upload artifacts and test reports | — |
| 9 | Human review and approval | No approval |

Keep it small: one workflow file, one job per stage group, total runtime target set in the ADR. Full regression, performance and accessibility runs are separate, triggered manually or before a release.

## 3. GitHub Actions security (the repository is public)

- `permissions:` set at the top of each workflow, default `contents: read`; widen only per job with a reason.
- Third-party actions pinned to a **full commit SHA** (with the version in a comment); official `actions/*` pinned the same way.
- No secrets in workflows triggered by forks. Avoid `pull_request_target`; if ever used, never check out or run the PR's code with secrets available.
- Never interpolate untrusted input (PR titles, branch names, issue text) directly into `run:` scripts; pass it through environment variables.
- Secrets only in GitHub encrypted secrets/environments, never in the repository, logs or artifacts; mask any derived value.
- Protect `main`: required checks, no force push, review before merge.
- Dependabot (or equivalent) for actions and dependencies, reviewed by a human.
- Review every workflow change with `gha-security-review` once it is approved and installed, plus a human read.

## 4. Environments and configuration

| Environment | Purpose | Data |
|---|---|---|
| Local | Development and agent work | Synthetic seed |
| CI | Automated checks | Synthetic seed, recreated per run |
| Demo / test | Review by management and the BO | Synthetic or BO-approved sample (Q-40) |
| Production | Only if in scope (Q-35) | Real data, per Q-37 |

- All configuration through environment variables; a committed `.env.example` lists every variable with a safe placeholder and a description. The real `.env` is git-ignored.
- Map provider keys, database passwords and session secrets differ per environment.
- The app refuses to start when a required variable is missing, with a clear message.

## 5. Build and run (delivery)

The release must run from a clean machine by following the README only (checked by `release-readiness`):

- Exact prerequisites with versions (runtime, database, optional Docker).
- One command per step: install, configure, migrate, seed, start, test.
- If Docker is approved: a `docker compose` file that starts frontend, backend and database together, with health checks and named volumes. If not: equivalent local scripts.
- Database migrations are versioned and run automatically or by one documented command; a fresh install and an upgrade from the previous release are both tested.
- Seed script loads the synthetic 10,000-asset dataset for demos and performance tests.

## 6. Operations basics (sized for a small system)

- **Health check:** an endpoint reporting app and database status, used by Docker/hosting and the smoke test.
- **Logging:** structured logs with request ID, user ID (not personal data beyond need), action and result; no passwords, tokens or full coordinates of sensitive assets in logs (Q-37). Errors logged once with context.
- **Error tracking/monitoring:** logs + health check are the baseline; anything more (metrics stack, external tracker) needs a reason in the ADR.
- **Backup:** automated database backup and photo storage backup on a schedule; retention as decided with the BO.
- **Restore:** a documented restore procedure **tested at least once** before release, with the time it took.
- **Rollback:** previous release artifacts kept; rollback = redeploy previous version + database restore or a reversible migration. Steps written and tried on the demo environment.

## 7. Release

1. `release-readiness` report: `READINESS_<version>.md` with evidence.
2. Release notes listing F-xx delivered, known issues (B-xx with workarounds) and upgrade steps.
3. Third-party notices updated (`THIRD_PARTY_NOTICES.md`).
4. Human Owner approves → tag `v<major>.<minor>.<patch>` → push. Agents never tag or push on their own.
5. Handover package: run instructions, configuration list, backup/restore and rollback steps, test report, final assignment report.

## 8. Gate checklist

- **Phase 03:** ADR for hosting/deployment and containers; pipeline stages and tools chosen; secrets approach; backup/restore approach.
- **Phase 04:** workflow file reviewed (permissions, pinned SHAs, no fork secrets); pipeline green on `main`; `.env.example` complete.
- **Phase 06:** clean install verified; restore and rollback tried; release-readiness verdict READY or accepted conditions recorded.

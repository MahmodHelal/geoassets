# Independent security review — T-05 authentication (Codex, 2026-12-21)

- **Reviewer:** Codex CLI 0.166.0, read-only sandbox, `--ignore-user-config`; static reading of `main` at `4d18027`; tests not run by the reviewer.
- **Scope:** `apps/api/src/modules/auth/`, `platform/{access,routes,app,logger,errors}.ts`, `cli/admin.ts`, `modules/users/service.ts`, and their tests, against ADR-008, PS §5.2, §6, §10, §16, DEC-70, DEC-78, DEC-79.
- **Why one review:** T-05 is the security-critical task of wave 2 (DEC-74: one independent review per major deliverable).
- **Fixed in:** branch `task/T-05-review-fixes` (one test per finding, each seen failing first).

| # | Severity | Finding | Disposition | Test |
|---|---|---|---|---|
| 1 | High | A sign-in verifying the old password could insert its session after a concurrent password reset had deleted all sessions | Fixed: the session is inserted only in a transaction that locks the user row and confirms the verified hash is still current and the account active | `review #1` (race, 6 rounds; failed before the fix) |
| 2 | High | Parallel wrong passwords could all pass the 5-per-username and 100-per-IP limits (count, verify and record were separate) | Fixed: a failure is recorded **before** verification and counted together with concurrent attempts; over the limit → removed and 429; removed again on success | `review #2` (20 parallel attempts → ≤ 5 checked) |
| 3 | Medium | The block ended when the oldest failure left the 15-minute window, not 15 minutes after the 5th failure | Fixed: blocked while some failure of the last 15 minutes had ≥ limit failures in the 15 minutes ending at it | `review #3` (failures at 0/4/8/12/14 min → blocked until 29 min) |
| 4 | Medium | Self password reset passed with the actor's id in upper case | Fixed: compares the stored id | `review #4` |
| 5 | Medium | `startsWith("http://localhost")` also matched `http://localhost.example.org`, so the cookie lost `Secure` | Fixed: parsed origin; only `http:` with hostname exactly `localhost` | `review #5` |
| 6 | Low | Role change, activation and deactivation had no own events (PS §10 lists them) | Fixed: `user.role_changed`, `user.activated`, `user.deactivated` with actor and target | `review #6` |
| 7 | Low | A refused sign-in of an inactive account was not counted | Fixed: the failure stays recorded | `review #7` |

**Checked and OK by the reviewer:** token generation and storage, cookie flags, idle and absolute expiry, per-request reload with role from the user row, default deny including HEAD/OPTIONS/404/SPA fallback, exact Origin check, generic invalid-credential answer with dummy verify, admin CLI hidden prompt and non-TTY refusal, ordered last-admin locking, strict PATCH schema, no forwarded-header IP spoofing (Fastify default `trustProxy` off).

**Residual note:** the IP limit now also reserves before verification; with many users signing in at the same moment from one office IP, each attempt briefly holds one reservation, so the limit (100 failures) is not reached by successes (DEC-78).

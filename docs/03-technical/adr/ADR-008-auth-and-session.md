# ADR-008 — Authentication: username + password, Argon2id, server-side sessions checked on every request

> **Status:** Proposed, 2026-12-15 — part of Engineering Planning v1, awaiting the BO's explicit approval (DEC-48). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
BRL-01, BRL-23, DEC-16, DEC-18, DEC-46, DEC-70: sign-in for all data; usernames matched ignoring case; passwords case-sensitive; reset only by an Administrator; deactivation or role change effective at the next protected request; first Administrator, credential handling and secure recovery set in Engineering Planning; security logs.

## Options
| Option | For | Against |
|---|---|---|
| **A. Server-side session in PostgreSQL, opaque token in an HttpOnly cookie** | Each request loads the session and the user → deactivation and role changes take effect immediately (BRL-23); sign-out deletes the session; nothing sensitive in the browser | One DB read per request (negligible at our scale) |
| B. JWT access token (+ refresh) | Stateless | A role change or deactivation waits for token expiry unless a deny-list is added — which is a session store again |
| C. External identity provider (Keycloak, Entra ID) | Mature features | Extra service; integrations are future work (DEC-13, DEC-15) |

## Decision
**A.** Details:
- Token: 32 random bytes, sent as cookie `ga_session` (`HttpOnly`, `SameSite=Strict`, `Secure` always except when the app is opened as `http://localhost`, `Path=/`). Any other access — for example a phone on the local network — goes through the HTTPS profile of ADR-012, never plain HTTP; only its SHA-256 hash is stored.
- Every protected request: find the session, check not expired, load the user, refuse if the user is inactive, take the role from the user row (not from the session). → BRL-23.
- Passwords: Argon2id (`@node-rs/argon2`, library defaults ≥ OWASP minimums). Usernames stored as entered and compared through `lower(username)` with a unique index.
- Unsafe methods (POST/PATCH/DELETE) additionally require the `Origin` header to match the app origin (CSRF defence besides `SameSite=Strict`).
- **First Administrator:** a one-off command `npm run admin:create` asks for the username, full name and password on the terminal (no default password anywhere in the repository). **Recovery** if every Administrator loses access: the same command with `--reset-password <username>`, run by whoever operates the server; it is logged.
- **Proposed policy values (need the BO's approval, DEC-16):**

| Item | Proposed value | Reason |
|---|---|---|
| Password length | 12–128 characters, any characters, not equal to the username | Meets OWASP ASVS 4.0.3 V2.1.1 (≥ 12) and NIST SP 800-63B (length over composition rules) |
| Failed sign-ins | After 5 failures for one username within 15 minutes, that username is blocked for 15 minutes; per-IP limit 20 attempts / 15 minutes | Slows guessing without a permanent lockout that an attacker could use to block the Admins |
| Session | Ends after 60 minutes without activity, and at most 12 hours after sign-in | A field work day; idle timeout limits a lost phone |
| Password reset by an Admin | Also ends all of that user's sessions | "The old password stops working" (AC-02.3) should not leave old sessions alive |
| Message on failure | Unknown username and wrong password share one message; a deactivated account gets its own message | Follows AC-01.3 and AC-01.4 |

## Consequences
- Security log events: sign-in success, sign-in failure, block, sign-out, account create/edit/role change/activation/deactivation/password reset, permission denied, admin CLI use (NFR-08). Logs never contain passwords or session tokens.

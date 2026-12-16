# ADR-008 — Authentication: username + password, Argon2id, server-side sessions checked on every request

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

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
- **First Administrator (DEC-79):** a one-off command `npm run admin:create` asks for the username and full name, then reads the password from a hidden terminal prompt (no echo). The password is **never** accepted as a command argument, environment variable or file, so it cannot reach the shell history, and it is never written to any log. No default password exists anywhere in the repository. **Recovery** if every Administrator loses access: the same command with `--reset-password <username>` (password again from the hidden prompt), run by whoever operates the server; it ends **all** of that user's sessions. Both uses write a security log event (who, what, when; no password).
- **Policy values** (direction approved by the BO, values an engineering responsibility — DEC-16, DEC-78):

| Item | Value | Reason |
|---|---|---|
| Password length | 12–128 characters, any characters, not equal to the username | Meets OWASP ASVS 4.0.3 V2.1.1 (≥ 12) and NIST SP 800-63B (length over composition rules) |
| Failed sign-ins | After 5 failures for one username within 15 minutes, that username is blocked for 15 minutes; per-IP limit: 100 **failed** sign-ins / 15 minutes (successful sign-ins are not counted) | Slows guessing without a permanent lockout that an attacker could use to block the Admins. Users of one organization may share one IP address (DEC-78): the per-username block is the main protection, and the per-IP limit is set high enough that 50 colleagues behind one address are not blocked by normal mistakes |
| Session | Ends after 60 minutes without activity, and at most 12 hours after sign-in | A field work day; idle timeout limits a lost phone |
| Password reset by an Admin | Also ends all of that user's sessions | "The old password stops working" (AC-02.3) should not leave old sessions alive |
| Message on failure | Unknown username and wrong password share one message; a deactivated account gets its own message | Follows AC-01.3 and AC-01.4 |

## Consequences
- Security log events: sign-in success, sign-in failure, block, sign-out, account create/edit/role change/activation/deactivation/password reset, permission denied, admin CLI use (NFR-08). Logs never contain passwords or session tokens.

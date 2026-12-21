import { createHash, randomBytes } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AppContext } from "../../app.ts";
import type { Authorize } from "../../platform/access.ts";
import { sendProblem } from "../../platform/problem.ts";
import { dummyVerify, verifyPassword } from "./passwords.ts";
import { authRepo, type SessionUser } from "./repo.ts";

export const SESSION_COOKIE = "ga_session";
const WINDOW_MS = 15 * 60_000; // ADR-008 throttling window
const MAX_USERNAME_FAILURES = 5; // per username / 15 min
const MAX_IP_FAILURES = 100; // failed sign-ins per IP / 15 min (DEC-78)
const TOUCH_EVERY_MS = 60_000; // last_seen_at at most once a minute

declare module "fastify" {
  interface FastifyRequest {
    user?: Omit<SessionUser, "isActive">;
    sessionHash?: Buffer;
  }
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest();

export type LoginResult =
  | { kind: "ok"; user: Omit<SessionUser, "isActive">; token: string; expiresAt: Date }
  | { kind: "blocked" }
  | { kind: "invalid" }
  | { kind: "inactive" };

export function authService({ db, config, now }: AppContext) {
  const repo = authRepo(db);

  async function login(
    username: string,
    password: string,
    ip: string | null,
    log: FastifyRequest["log"],
  ): Promise<LoginResult> {
    const at = now();
    const usernameCi = username.toLowerCase();
    const since = new Date(at.getTime() - WINDOW_MS);
    const blocked = () => {
      log.warn({ event: "auth.blocked", username: usernameCi, ip }, "sign-in blocked");
      return { kind: "blocked" } as const;
    };
    if (
      (await repo.isBlocked({ usernameCi }, at, since, MAX_USERNAME_FAILURES)) ||
      (ip !== null && (await repo.isBlocked({ ip }, at, since, MAX_IP_FAILURES)))
    ) {
      return blocked();
    }

    // Review #2: reserve a failure first, then count it with every concurrent attempt, so parallel
    // requests cannot all pass the limit. A successful sign-in removes its reservation.
    const failureId = await repo.recordFailure(usernameCi, ip, at);
    if (
      (await repo.countFailures({ usernameCi }, since)) > MAX_USERNAME_FAILURES ||
      (ip !== null && (await repo.countFailures({ ip }, since)) > MAX_IP_FAILURES)
    ) {
      await repo.deleteFailure(failureId);
      return blocked();
    }

    const found = await repo.findUserForLogin(usernameCi);
    const ok = found
      ? await verifyPassword(found.passwordHash, password)
      : await dummyVerify(password);
    const failed = () => {
      log.info(
        { event: "auth.login_failed", username: usernameCi, ip, targetId: found?.id ?? null },
        "sign-in failed",
      );
      return { kind: "invalid" } as const;
    };
    if (!found || !ok) return failed();
    if (!found.isActive) {
      // Review #7: the failure stays recorded.
      log.info(
        { event: "auth.login_failed", reason: "inactive", targetId: found.id, ip },
        "sign-in refused",
      );
      return { kind: "inactive" };
    }

    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(at.getTime() + config.sessionMaxHours * 3_600_000);
    const created = await repo.createSessionIfUnchanged(
      found.id,
      found.passwordHash,
      { tokenHash: hashToken(token), now: at, expiresAt },
      failureId,
    );
    if (!created) return failed(); // password reset or account deactivated meanwhile
    log.info({ event: "auth.login_succeeded", actorId: found.id, ip }, "signed in");
    const { id, username: name, fullName, role } = found;
    return { kind: "ok", user: { id, username: name, fullName, role }, token, expiresAt };
  }

  async function logout(request: FastifyRequest) {
    if (request.sessionHash) await repo.deleteSession(request.sessionHash);
    request.log.info({ event: "auth.logout", actorId: request.userId }, "signed out");
  }

  /** PS §6.1: loads session + user on every protected request; role comes from the user row (BRL-23). */
  const authorize: Authorize = async (request: FastifyRequest, reply: FastifyReply, role) => {
    const token = request.cookies[SESSION_COOKIE];
    if (!token) return deny(reply, 401);
    const tokenHash = hashToken(token);
    const session = await repo.findSession(tokenHash);
    if (!session) return deny(reply, 401);

    const at = now().getTime();
    const idleMs = config.sessionIdleMin * 60_000;
    if (at >= session.expiresAt.getTime() || at - session.lastSeenAt.getTime() > idleMs) {
      await repo.deleteSession(tokenHash);
      return deny(reply, 401);
    }
    if (!session.isActive) {
      await repo.deleteUserSessions(session.id);
      return deny(reply, 401);
    }
    if (role === "admin" && session.role !== "admin") {
      request.log.warn(
        { event: "access.denied", actorId: session.id, route: request.routeOptions.url },
        "access denied",
      );
      sendProblem(reply, 403, "forbidden");
      return false;
    }
    if (at - session.lastSeenAt.getTime() >= TOUCH_EVERY_MS)
      await repo.touchSession(tokenHash, new Date(at));

    const { id, username, fullName, role: userRole } = session;
    request.user = { id, username, fullName, role: userRole };
    request.userId = id;
    request.sessionHash = tokenHash;
    return true;
  };

  function deny(reply: FastifyReply, status: 401) {
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    sendProblem(reply, status, "unauthenticated");
    return false;
  }

  return { login, logout, authorize };
}

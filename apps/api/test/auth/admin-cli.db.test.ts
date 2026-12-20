import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { runAdminCli, type CliIo } from "../../src/cli/admin.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { verifyPassword } from "../../src/modules/auth/passwords.ts";
import { captureStream } from "../platform/helpers.ts";
import { createLogger } from "../../src/platform/logger.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";

const reason = await dbUnavailableReason("T-05 admin CLI tests");
const GOOD = "Strong-Admin-Pass-1";

function io(answers: { username?: string; fullName?: string; passwords: string[] }) {
  const out: string[] = [];
  const passwords = [...answers.passwords];
  const fake: CliIo = {
    ask: async (q) =>
      q.toLowerCase().includes("full")
        ? (answers.fullName ?? "First Admin")
        : (answers.username ?? "first.admin"),
    askHidden: async () => passwords.shift() ?? "",
    print: (line) => out.push(line),
  };
  return { fake, out };
}

describe.skipIf(Boolean(reason))("T-05 admin CLI (DEC-79)", () => {
  let db: TestDb;
  let log: ReturnType<typeof captureStream>;
  const run = (args: string[], cli: CliIo) =>
    runAdminCli(args, { db, io: cli, logger: createLogger("info", log.stream) });

  beforeAll(() => {
    db = createTestDb();
  });
  afterAll(() => db.destroy());
  beforeEach(async () => {
    await resetTestDatabase(db);
    log = captureStream();
  });

  test("DEC-79 admin:create creates an active Administrator from the hidden prompt", async () => {
    const { fake } = io({ passwords: [GOOD, GOOD] });
    expect(await run([], fake)).toBe(0);
    const user = await db.selectFrom("users").selectAll().executeTakeFirstOrThrow();
    expect(user).toMatchObject({ username: "first.admin", role: "admin", is_active: true });
    expect(await verifyPassword(user.password_hash, GOOD)).toBe(true);
    expect(log.text()).toMatch(/"event":"admin_cli.used"/);
    expect(log.text()).not.toContain(GOOD);
  });

  test("DEC-78 admin:create refuses a weak password and a password equal to the username", async () => {
    expect(await run([], io({ passwords: ["short", "short"] }).fake)).not.toBe(0);
    expect(
      await run(
        [],
        io({ username: "admin.user.long", passwords: ["admin.user.long", "admin.user.long"] }).fake,
      ),
    ).not.toBe(0);
    expect(await db.selectFrom("users").select("id").execute()).toHaveLength(0);
  });

  test("DEC-79 a password passed as an argument is refused", async () => {
    const { fake, out } = io({ passwords: [GOOD, GOOD] });
    expect(await run(["--password", GOOD], fake)).toBe(2);
    expect(await run([GOOD], fake)).toBe(2);
    expect(out.join("\n")).toMatch(/hidden prompt/);
    expect(await db.selectFrom("users").select("id").execute()).toHaveLength(0);
  });

  test("DEC-79 the two hidden entries must match", async () => {
    expect(await run([], io({ passwords: [GOOD, `${GOOD}x`] }).fake)).not.toBe(0);
  });

  test("DEC-79 --reset-password sets a new password and ends all of that user's sessions", async () => {
    await run([], io({ passwords: [GOOD, GOOD] }).fake);
    const user = await db.selectFrom("users").select(["id", "version"]).executeTakeFirstOrThrow();
    const expires = new Date(Date.now() + 3_600_000);
    await db
      .insertInto("sessions")
      .values([
        { token_hash: Buffer.alloc(32, 1), user_id: user.id, expires_at: expires },
        { token_hash: Buffer.alloc(32, 2), user_id: user.id, expires_at: expires },
      ])
      .execute();
    const NEW = "Another-Strong-Pass-2";
    expect(await run(["--reset-password", "FIRST.ADMIN"], io({ passwords: [NEW, NEW] }).fake)).toBe(
      0,
    );
    const after = await db
      .selectFrom("users")
      .select(["password_hash", "version"])
      .executeTakeFirstOrThrow();
    expect(await verifyPassword(after.password_hash, NEW)).toBe(true);
    expect(after.version).toBe(user.version + 1);
    expect(await db.selectFrom("sessions").select("user_id").execute()).toHaveLength(0);
    expect(log.text()).toMatch(/"action":"reset_password"/);
    expect(log.text()).not.toContain(NEW);
  });

  test("DEC-79 --reset-password for an unknown user fails without changes", async () => {
    expect(
      await run(["--reset-password", "nobody"], io({ passwords: [GOOD, GOOD] }).fake),
    ).not.toBe(0);
  });
});

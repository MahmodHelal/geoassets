import { createInterface } from "node:readline";
import { passwordResetSchemaFor, userCreateSchema, USERNAME_PATTERN } from "@geoassets/shared";
import { sql, type Kysely } from "kysely";
import type { FastifyBaseLogger } from "fastify";
import { createDb } from "../db/index.ts";
import type { DB } from "../db/types.ts";
import { hashPassword } from "../modules/auth/passwords.ts";
import { createLogger } from "../platform/logger.ts";

/**
 * DEC-79: create the first Administrator, or recover access with --reset-password.
 * The password is read only from a hidden terminal prompt — never from an argument,
 * an environment variable or a file — and is never logged.
 */
export type CliIo = {
  ask(question: string): Promise<string>;
  askHidden(question: string): Promise<string>;
  print(line: string): void;
};

const USAGE = [
  "Usage: npm run admin:create                         create the first Administrator",
  "       npm run admin:create -- --reset-password <username>   set a new password and end that user's sessions",
  "Passwords are read from a hidden prompt only; they are never accepted as arguments.",
].join("\n");

export async function runAdminCli(
  args: string[],
  deps: { db: Kysely<DB>; io: CliIo; logger: FastifyBaseLogger },
): Promise<number> {
  const { db, io, logger } = deps;
  const reset =
    args.length === 2 && args[0] === "--reset-password" && USERNAME_PATTERN.test(args[1] ?? "");
  if (!(args.length === 0 || reset)) {
    io.print(USAGE);
    return 2;
  }

  if (reset) {
    const target = await db
      .selectFrom("users")
      .select(["id", "username"])
      .where(sql<string>`lower(username)`, "=", args[1]!.toLowerCase())
      .executeTakeFirst();
    if (!target) {
      io.print("No account with that username.");
      return 1;
    }
    const password = await readNewPassword(io);
    if (!password) return 1;
    if (!passwordResetSchemaFor(target.username).safeParse({ password }).success) {
      io.print("Password refused: 12–128 characters and not equal to the username.");
      return 1;
    }
    const passwordHash = await hashPassword(password);
    await db.transaction().execute(async (trx) => {
      await trx
        .updateTable("users")
        .set({ password_hash: passwordHash, version: sql`version + 1`, updated_at: sql`now()` })
        .where("id", "=", target.id)
        .execute();
      await trx.deleteFrom("sessions").where("user_id", "=", target.id).execute();
    });
    logger.info(
      { event: "admin_cli.used", action: "reset_password", targetId: target.id },
      "admin CLI",
    );
    io.print(`Password reset for ${target.username}; all of their sessions have ended.`);
    return 0;
  }

  const username = (await io.ask("Username: ")).trim();
  const fullName = (await io.ask("Full name: ")).trim();
  const password = await readNewPassword(io);
  if (!password) return 1;
  const parsed = userCreateSchema.safeParse({ username, fullName, role: "admin", password });
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => i.path.join(".")))].join(", ");
    io.print(
      `Refused (${fields}): username 3–30 of A–Z a–z 0–9 . - _; full name required; password 12–128 characters, not equal to the username.`,
    );
    return 1;
  }
  const taken = await db
    .selectFrom("users")
    .select("id")
    .where(sql<string>`lower(username)`, "=", username.toLowerCase())
    .executeTakeFirst();
  if (taken) {
    io.print("That username is already taken. Use --reset-password to recover access.");
    return 1;
  }
  const created = await db
    .insertInto("users")
    .values({
      username,
      full_name: fullName,
      role: "admin",
      password_hash: await hashPassword(password),
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  logger.info({ event: "admin_cli.used", action: "create", targetId: created.id }, "admin CLI");
  io.print(`Administrator ${username} created.`);
  return 0;
}

async function readNewPassword(io: CliIo): Promise<string | undefined> {
  const first = await io.askHidden("Password (hidden): ");
  const second = await io.askHidden("Repeat password (hidden): ");
  if (first !== second) {
    io.print("The two passwords differ.");
    return undefined;
  }
  return first;
}

function terminalIo(): CliIo {
  const print = (line: string) => process.stdout.write(`${line}\n`);
  const ask = (question: string) =>
    new Promise<string>((resolve) => {
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer);
      });
    });
  const askHidden = (question: string) =>
    new Promise<string>((resolve, reject) => {
      if (!process.stdin.isTTY) {
        reject(
          new Error("A terminal is required: the password is read from a hidden prompt only."),
        );
        return;
      }
      const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
      // Echo only the question, never the typed characters (readline has no public mute option).
      const muted = rl as unknown as { _writeToOutput: (s: string) => void };
      muted._writeToOutput = (s: string) => {
        if (s.includes(question)) process.stdout.write(question);
      };
      rl.question(question, (answer) => {
        rl.close();
        process.stdout.write("\n");
        resolve(answer);
      });
    });
  return { ask, askHidden, print };
}

if (import.meta.main && !process.stdin.isTTY) {
  // DEC-79: no piped or redirected input, so a password can never come from a file.
  process.stderr.write("A terminal is required: the password is read from a hidden prompt only.\n");
  process.exitCode = 1;
} else if (import.meta.main) {
  const db = createDb();
  try {
    process.exitCode = await runAdminCli(process.argv.slice(2), {
      db,
      io: terminalIo(),
      logger: createLogger("info"),
    });
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exitCode = 1;
  } finally {
    await db.destroy();
  }
}

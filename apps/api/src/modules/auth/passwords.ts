import { randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";

/** ADR-008: Argon2id with the library defaults (≥ OWASP minimums). */
export function hashPassword(password: string): Promise<string> {
  return hash(password); // @node-rs/argon2 defaults to Argon2id
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

let dummyHash: Promise<string> | undefined;

/** FD F-01: verify against a throwaway hash for unknown users, so timing does not reveal usernames. */
export async function dummyVerify(password: string): Promise<false> {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  await verifyPassword(await dummyHash, password);
  return false;
}

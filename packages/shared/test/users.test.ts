import { expect, test } from "vitest";
import * as shared from "../src/index.js";

const user = {
  username: "Ali.Saleh-2_",
  fullName: "علي صالح",
  role: "viewer",
  password: "  MixedCase!  ",
};

test("AC-01.6 login preserves username case and password characters", () => {
  const credentials = { username: "ali.SALEH", password: user.password };
  expect(shared.loginSchema.parse(credentials)).toEqual(credentials);
  expect(shared.loginSchema.safeParse({ username: "ali" }).success).toBe(false);
  expect(shared.loginSchema.safeParse({ password: user.password }).success).toBe(false);
});

test("BRL-23 usernames accept 3 and 30 characters and refuse 2 and 31", () => {
  for (const [length, accepted] of [
    [2, false],
    [3, true],
    [30, true],
    [31, false],
  ] as const) {
    const username = "a".repeat(length);
    expect(shared.userCreateSchema.safeParse({ ...user, username }).success).toBe(accepted);
    expect(shared.loginSchema.safeParse({ username, password: user.password }).success).toBe(
      accepted,
    );
  }
});

test("AC-02.9 usernames allow .-_ and digits but refuse spaces and Arabic letters", () => {
  expect(shared.userCreateSchema.parse(user)).toEqual(user);
  for (const username of ["a b", " ali", "علي", "ali@"]) {
    expect(shared.userCreateSchema.safeParse({ ...user, username }).success).toBe(false);
    expect(shared.loginSchema.safeParse({ username, password: user.password }).success).toBe(false);
  }
});

test("DEC-78 passwords accept 12 and 128 code points and refuse 11 and 129", () => {
  for (const [length, accepted] of [
    [11, false],
    [12, true],
    [128, true],
    [129, false],
  ] as const) {
    const password = "🌳".repeat(length);
    expect(shared.userCreateSchema.safeParse({ ...user, password }).success).toBe(accepted);
    expect(shared.passwordResetSchema.safeParse({ password }).success).toBe(accepted);
  }
});

test("DEC-78 create and reset refuse the username as the new password", () => {
  const password = user.username;
  expect(shared.userCreateSchema.safeParse({ ...user, password }).error?.issues[0].path).toEqual([
    "password",
  ]);
  const reset = shared.passwordResetSchemaFor(user.username);
  expect(reset.safeParse({ password }).error?.issues[0].path).toEqual(["password"]);
  expect(reset.parse({ password: user.password })).toEqual({ password: user.password });
  expect(reset.safeParse(user).success).toBe(false);
});

test("AC-02.9 full names require text and allow 100 code points but refuse 101", () => {
  const fullName = "🌳".repeat(100);
  expect(shared.userCreateSchema.parse({ ...user, fullName }).fullName).toBe(fullName);
  for (const invalid of ["", "   ", fullName + "a"]) {
    expect(shared.userCreateSchema.safeParse({ ...user, fullName: invalid }).success).toBe(false);
    expect(shared.userUpdateSchema.safeParse({ version: 1, fullName: invalid }).success).toBe(
      false,
    );
  }
});

test("AC-02.2 user edits require an integer version and only editable fields", () => {
  const patch = { version: 1, role: "admin", isActive: false };
  expect(shared.userUpdateSchema.parse(patch)).toEqual(patch);
  expect(shared.userUpdateSchema.parse({ version: 2, fullName: "Ali" })).toEqual({
    version: 2,
    fullName: "Ali",
  });
  for (const invalid of [
    { role: "admin" },
    { version: 1.5 },
    { version: 1, isActive: 1 },
    { version: 1, username: "ali" },
    { version: 1, password: user.password },
  ]) {
    expect(shared.userUpdateSchema.safeParse(invalid).success).toBe(false);
  }
  expect(shared.userCreateSchema.safeParse({ ...user, role: "editor" }).success).toBe(false);
});

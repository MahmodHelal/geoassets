import { z } from "zod";
import { roles } from "../enums.js";
import {
  MAX_FULL_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  USERNAME_PATTERN,
  passwordDiffersFromUsername,
} from "../limits.js";
import { textField, version } from "./fields.js";

const username = z.string().regex(USERNAME_PATTERN);
const password = textField(MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH);
const fullName = textField(1, MAX_FULL_NAME_LENGTH).refine((value) => value.trim() !== "");
const role = z.enum(roles);

export const loginSchema = z.strictObject({ username, password });

export const userCreateSchema = z
  .strictObject({ username, fullName, role, password })
  .refine((user) => passwordDiffersFromUsername(user.password, user.username), {
    path: ["password"],
  });

export const userUpdateSchema = z.strictObject({
  fullName: fullName.optional(),
  role: role.optional(),
  isActive: z.boolean().optional(),
  version,
});

export const passwordResetSchema = z.strictObject({ password });

// The username comes from the target account, never from the reset request.
export function passwordResetSchemaFor(storedUsername: string) {
  return passwordResetSchema.refine(
    (data) => passwordDiffersFromUsername(data.password, storedUsername),
    { path: ["password"] },
  );
}

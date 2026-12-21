import type { TFunction } from "i18next";
import { ApiError } from "./api.ts";

/** PS §8: an API error code → a message in the interface language; unknown codes show the code. */
export function errorText(t: TFunction, error: unknown): string {
  const code = error instanceof ApiError ? error.code : "unknown";
  const key = `errors.${code}`;
  return t(key, { code, defaultValue: "" }) || t("errors.unknown", { code });
}

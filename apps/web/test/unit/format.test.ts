import { expect, test } from "vitest";
import { formatDate, formatNumber } from "../../src/shared/format.ts";

/** T-15 — F-13: AC-13.3 (PS §8, DEC-23, DEC-57). */
test("AC-13.3 dates are the Riyadh calendar day as DD/MM/YYYY", () => {
  expect(formatDate("2026-12-14T22:30:00Z")).toBe("15/12/2026");
  expect(formatDate("2026-12-14T20:59:59Z")).toBe("14/12/2026");
});

test("AC-13.3 digits are Latin whatever the interface language (one formatter for both)", () => {
  expect(formatDate("2026-01-05T09:00:00Z")).toBe("05/01/2026");
  expect(formatNumber(12345)).toBe("12,345");
  expect(formatDate("2026-01-05T09:00:00Z") + formatNumber(12345)).not.toMatch(
    /[\u0660-\u0669\u06F0-\u06F9]/,
  );
});

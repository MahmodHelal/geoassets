import { expect, test } from "vitest";
import { formatDate, formatDay, formatNumber, parseDay } from "../../src/shared/format.ts";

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

test("B-26 AC-13.4 a calendar day is shown as DD/MM/YYYY; anything else as empty", () => {
  expect(formatDay("2026-04-03")).toBe("03/04/2026");
  expect(formatDay("")).toBe("");
  expect(formatDay("garbage")).toBe("");
});

test("B-26 AC-13.4 a typed day is read as day, month, year", () => {
  for (const typed of [
    "03/04/2026",
    "3/4/2026",
    "03-04-2026",
    " 03.04.2026 ",
    "03042026",
    "٠٣/٠٤/٢٠٢٦",
  ])
    expect(parseDay(typed), typed).toBe("2026-04-03");
  expect(parseDay("29/02/2028")).toBe("2028-02-29");
});

test("B-26 incomplete or impossible days are refused", () => {
  for (const typed of [
    "",
    "03/04",
    "03/04/26",
    "12/20/2026",
    "31/04/2026",
    "29/02/2026",
    "00/01/2026",
    "2026-04-03",
    "abc",
  ])
    expect(parseDay(typed), typed).toBeNull();
});

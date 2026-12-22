import { expect, test } from "vitest";
import { hiding, readFilters } from "../../src/features/assets/filters.ts";
import { isDay } from "../../src/shared/format.ts";

const read = (search: string) => readFilters(new URLSearchParams(search));

test("B-54 days that do not exist are not days", () => {
  for (const day of ["", "bad", "2026-02-31", "0000-01-01", "2026-1-1", "2026-01-01T00:00"])
    expect(isDay(day), day).toBe(false);
  for (const day of ["2028-02-29", "0001-01-01"]) expect(isDay(day), day).toBe(true);
});

test("B-54 a link's impossible or reversed dates are left out, its other filters stay", () => {
  expect(read("from=bad&to=2026-05-01&status=good")).toMatchObject({
    from: "",
    to: "2026-05-01",
    status: "good",
  });
  expect(read("from=2026-05-02&to=2026-05-01")).toMatchObject({ from: "", to: "" });
  expect(read("from=2026-05-01&to=2026-05-01")).toMatchObject({
    from: "2026-05-01",
    to: "2026-05-01",
  });
});

test("B-57 only the filters that would hide the new asset are named", () => {
  const asset = {
    name: "حديقة الأمل",
    number: 125,
    categoryId: "c1",
    status: "good" as const,
    registeredAt: "2026-05-10T22:30:00Z", // 11 May in Riyadh
  };
  const off = (search: string) => hiding(read(search), asset);
  expect(off("")).toEqual([]);
  expect(off("status=good&from=2026-05-11&to=2026-05-11")).toEqual([]);
  expect(off(`q=${encodeURIComponent("الامل")}`)).toEqual([]); // the server ignores the hamza too
  expect(off("q=12")).toEqual([]);
  expect(off("q=school&status=out_of_service")).toEqual(["q", "status"]);
  expect(off("to=2026-05-10")).toEqual(["to"]);
  expect(off("from=2026-05-12")).toEqual(["from"]);
});

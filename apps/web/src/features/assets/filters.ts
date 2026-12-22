import { assetStatuses, normalizeArabic, type AssetStatus } from "@geoassets/shared";
import { formatDate, isDay, parseDay } from "../../shared/format.ts";

/** FD F-08–F-10: the filter state lives in the URL, so a reload or a shared link keeps it. */
export type Filters = {
  q: string;
  categoryId: string;
  status: AssetStatus | "";
  from: string;
  to: string;
};
export const filterKeys = ["q", "categoryId", "status", "from", "to"] as const;

export function readFilters(params: URLSearchParams): Filters {
  const status = params.get("status") ?? "";
  // B-54: a link can hold anything. A day that does not exist, or a reversed range, is left out.
  const day = (key: "from" | "to") => (isDay(params.get(key) ?? "") ? params.get(key)! : "");
  const range = { from: day("from"), to: day("to") };
  return {
    q: params.get("q") ?? "",
    categoryId: params.get("categoryId") ?? "",
    status: (assetStatuses as readonly string[]).includes(status) ? (status as AssetStatus) : "",
    ...(rangeInvalid(range) ? { from: "", to: "" } : range),
  };
}

/** AC-10.7: a reversed range is never sent. */
export const rangeInvalid = (f: Pick<Filters, "from" | "to">) =>
  Boolean(f.from && f.to && f.from > f.to);

/** The query string for GET /api/assets (only set values). */
export function apiQuery(f: Filters) {
  const p = new URLSearchParams();
  for (const k of filterKeys) if (f[k]) p.set(k, f[k].trim());
  return p.toString();
}

export const hasFilters = (f: Filters) => filterKeys.some((k) => f[k] !== "");

/** The filters that would hide this asset, by the server's rules (B-57). */
export function hiding(
  f: Filters,
  a: {
    name: string;
    number: number;
    categoryId: string;
    status: AssetStatus;
    registeredAt: string;
  },
) {
  const text = f.q.trim();
  const day = parseDay(formatDate(a.registeredAt))!;
  const hides: Record<(typeof filterKeys)[number], boolean> = {
    q:
      text !== "" &&
      !normalizeArabic(a.name).includes(normalizeArabic(text)) &&
      !String(a.number).includes(text),
    categoryId: f.categoryId !== "" && f.categoryId !== a.categoryId,
    status: f.status !== "" && f.status !== a.status,
    from: f.from !== "" && day < f.from,
    to: f.to !== "" && day > f.to,
  };
  return filterKeys.filter((k) => hides[k]);
}

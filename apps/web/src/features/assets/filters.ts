import { assetStatuses, type AssetStatus } from "@geoassets/shared";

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
  return {
    q: params.get("q") ?? "",
    categoryId: params.get("categoryId") ?? "",
    status: (assetStatuses as readonly string[]).includes(status) ? (status as AssetStatus) : "",
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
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

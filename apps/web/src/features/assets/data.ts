import type { AssetStatus } from "@geoassets/shared";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../../app/api.ts";
import { apiQuery, type Filters } from "./filters.ts";

export type AssetItem = {
  id: string;
  number: number;
  name: string;
  categoryId: string;
  status: AssetStatus;
  latitude: number;
  longitude: number;
  registeredAt: string;
};
export type Category = {
  id: string;
  nameAr: string;
  nameEn: string;
  activeAssetCount: number;
  inUse: boolean;
  version: number;
};

/** BRL-17: one request feeds both the map and the list. */
export function useAssets(filters: Filters) {
  const qs = apiQuery(filters);
  return useQuery({
    queryKey: ["assets", qs],
    queryFn: ({ signal }) =>
      api<{ total: number; items: AssetItem[] }>(`/api/assets${qs ? `?${qs}` : ""}`, { signal }),
    placeholderData: (previous) => previous,
  });
}

/** `fresh`: read again together with data that names categories, such as the dashboard (B-58). */
export function useCategories({ fresh = false } = {}) {
  const { i18n } = useTranslation();
  const query = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<Category[]>("/api/categories"),
    staleTime: 60_000,
    ...(fresh
      ? { refetchOnWindowFocus: "always" as const, refetchOnMount: "always" as const }
      : {}),
  });
  const nameOf = (id: string) => {
    const c = query.data?.find((x) => x.id === id);
    return c ? (i18n.language === "ar" ? c.nameAr : c.nameEn) : "";
  };
  return { ...query, nameOf };
}

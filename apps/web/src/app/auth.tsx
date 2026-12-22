import type { Role } from "@geoassets/shared";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet, useLocation } from "react-router";
import { Alert, Skeleton } from "../components/Feedback.tsx";
import { ApiError } from "../shared/api.ts";
import { api } from "./api.ts";

export type Me = { id: string; username: string; fullName: string; role: Role };
export const meKey = ["me"] as const;

export function useMe() {
  return useQuery({
    queryKey: meKey,
    // The signal lets a sign-in give up an older check that is still under way (B-49).
    queryFn: ({ signal }) => api<Me>("/api/auth/me", { signal }),
    retry: false,
    staleTime: 60_000,
  });
}

export const signInPath = (next: string, ended = false) =>
  `/signin?${new URLSearchParams({ next, ...(ended ? { ended: "1" } : {}) })}`;

/** Default deny in the UI too: no session → sign-in, then back to the same screen (PS §9). */
export function RequireAuth() {
  const { t } = useTranslation();
  const me = useMe();
  const location = useLocation();
  if (me.isPending) return <Skeleton rows={4} label={t("common.loading")} />;
  if (me.error instanceof ApiError && me.error.status === 401)
    return <Navigate to={signInPath(location.pathname + location.search)} replace />;
  if (me.isError)
    return (
      <Alert kind="err" title={t("states.loadFailed")}>
        {t("states.loadFailedHint")}
      </Alert>
    );
  return <Outlet />;
}

/** Admin-only screens: hidden from Viewers; a direct visit shows "no permission" (DS §6). */
export function RequireAdmin({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const me = useMe();
  if (me.data?.role !== "admin") return <Alert kind="err">{t("states.noPermission")}</Alert>;
  return children ?? <Outlet />;
}

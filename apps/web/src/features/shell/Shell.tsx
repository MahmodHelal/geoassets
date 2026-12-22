import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, Outlet, useNavigate } from "react-router";
import { api } from "../../app/api.ts";
import { useMe } from "../../app/auth.tsx";
import { tellOtherTabs } from "../../app/session.ts";
import { Brand } from "../../components/Brand.tsx";
import { Button } from "../../components/Button.tsx";
import { useToast } from "../../components/Toast.tsx";
import { ApiError } from "../../shared/api.ts";
import { errorText } from "../../shared/errors.ts";
import { LangSwitch } from "./LangSwitch.tsx";
import s from "./shell.module.css";

const icon: Record<string, ReactNode> = {
  assets: (
    <path
      d="M12 3c-3.9 0-7 3-7 6.9C5 15 12 21 12 21s7-6 7-11.1C19 6 15.9 3 12 3z"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    />
  ),
  dashboard: (
    <path
      d="M5 20V10M12 20V4M19 20v-7"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  ),
  categories: (
    <path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  ),
  users: (
    <>
      <circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" fill="none" stroke="currentColor" strokeWidth="2" />
    </>
  ),
};

/** D-02 — F-01, F-13: role-based navigation (DS §3), account, language, sign-out. */
export function Shell() {
  const { t } = useTranslation();
  const me = useMe().data;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const items = ["assets", "dashboard", ...(me?.role === "admin" ? ["categories", "users"] : [])];
  const signOut = useMutation({
    mutationFn: () => api("/api/auth/logout", { method: "POST" }),
    onSuccess: () => {
      tellOtherTabs(null);
      queryClient.clear();
      void navigate("/signin", { replace: true });
    },
    // B-48: the session is still open. A 401 means that it had already ended: this tab goes to
    // sign-in by itself, and the other tabs are told.
    onError: (e) => {
      if (e instanceof ApiError && e.status === 401) tellOtherTabs(null);
      else toast(errorText(t, e));
    },
  });
  const links = (withIcons: boolean) =>
    items.map((k) => (
      <NavLink key={k} to={`/${k}`} className={s.tab}>
        {withIcons && (
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            {icon[k]}
          </svg>
        )}
        {t(`nav.${k}`)}
      </NavLink>
    ));

  // Right after sign-out the cached user is cleared before the redirect lands.
  if (!me) return null;

  return (
    <div className={s.app}>
      <header className={s.top}>
        <Brand size={26} label={undefined} />
        <span className={s.brandText} style={{ fontWeight: 700 }}>
          {t("app.name")}
        </span>
        <nav className={s.tabs} aria-label={t("nav.main")}>
          {links(false)}
        </nav>
        <span className={s.spacer} />
        <div className={s.acct}>
          <span dir="auto">{me.fullName}</span>
          <small>{t(`roles.${me.role}`)}</small>
        </div>
        <LangSwitch />
        <Button variant="text" onClick={() => signOut.mutate()} loading={signOut.isPending}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 17l5-5-5-5M21 12H9"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transform: "var(--flip, none)", transformOrigin: "center" }}
            />
          </svg>
          <span className={s.signOutText}>{t("auth.signOut")}</span>
        </Button>
      </header>
      {/* The page scrolls inside <main>; a tab stop lets keyboard users scroll a page that has no
          other control, such as the dashboard (WCAG 2.1.1, axe scrollable-region-focusable). */}
      <main className={s.main} tabIndex={0}>
        <Outlet />
      </main>
      <nav className={s.bottom} aria-label={t("nav.main")}>
        {links(true)}
      </nav>
    </div>
  );
}

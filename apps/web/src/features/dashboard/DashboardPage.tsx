import type { AssetStatus } from "@geoassets/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../app/api.ts";
import { Button } from "../../components/Button.tsx";
import { Alert, EmptyState, Skeleton } from "../../components/Feedback.tsx";
import { StatusBadge } from "../../components/Status.tsx";
import { formatNumber } from "../../shared/format.ts";
import { useCategories } from "../assets/data.ts";
import s from "./dashboard.module.css";

type Dashboard = {
  total: number;
  byCategory: { categoryId: string; count: number }[];
  byStatus: { status: AssetStatus; count: number }[];
};

function Bars({
  rows,
  max,
}: {
  rows: { key: string; label: ReactNode; text: string; count: number }[];
  max: number;
}) {
  return (
    <ul className={s.bars}>
      {rows.map((r) => (
        <li key={r.key} className={s.bar} aria-label={`${r.text}: ${formatNumber(r.count)}`}>
          <span>{r.label}</span>
          <span className={s.track} aria-hidden="true">
            <span
              className={s.fill}
              style={{ display: "block", inlineSize: `${max ? (r.count / max) * 100 : 0}%` }}
            />
          </span>
          <span className={s.count} data-testid="bar-count">
            {formatNumber(r.count)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** D-09 — F-12 (AC-12.1–12.3, BRL-18): labelled bars with the number on each; no drill-down (DEC-38). */
export function DashboardPage() {
  const { t } = useTranslation();
  const categories = useCategories({ fresh: true });
  const dashboard = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<Dashboard>("/api/dashboard"),
    refetchOnWindowFocus: true,
    refetchOnMount: "always",
  });
  const d = dashboard.data;
  // The names can come from an answer that is older than the counts: read them once more.
  const { data: names, refetch: refetchNames } = categories;
  useEffect(() => {
    if (names && d?.byCategory.some((c) => !names.some((n) => n.id === c.categoryId)))
      void refetchNames();
  }, [d, names, refetchNames]);
  const catMax = Math.max(0, ...(d?.byCategory.map((c) => c.count) ?? []));
  const statusMax = Math.max(0, ...(d?.byStatus.map((c) => c.count) ?? []));

  return (
    <div className={s.page} data-ready={d && categories.data ? "true" : undefined}>
      <h1>{t("dashboard.title")}</h1>
      <p className={s.sub}>{t("dashboard.sub")}</p>
      {dashboard.isPending && <Skeleton rows={4} label={t("common.loading")} />}
      {(dashboard.isError || categories.isError) && (
        <Alert kind="err" title={t("states.loadFailed")}>
          {t("states.loadFailedHint")}{" "}
          <Button
            variant="text"
            onClick={() => {
              void dashboard.refetch();
              void categories.refetch();
            }}
          >
            {t("common.retry")}
          </Button>
        </Alert>
      )}
      {d && (
        <>
          <section className={s.sect} aria-labelledby="dash-total">
            <h2 id="dash-total">{t("dashboard.total")}</h2>
            <div className={s.total} data-testid="dashboard-total">
              {formatNumber(d.total)}
            </div>
          </section>
          <section className={s.sect} aria-labelledby="dash-cat">
            <h2 id="dash-cat">{t("dashboard.byCategory")}</h2>
            {d.byCategory.length === 0 ? (
              <EmptyState title={t("dashboard.noCategories")} />
            ) : (
              <Bars
                max={catMax}
                rows={d.byCategory.map((c) => {
                  const name = categories.nameOf(c.categoryId);
                  return { key: c.categoryId, label: name, text: name, count: c.count };
                })}
              />
            )}
          </section>
          <section className={s.sect} aria-labelledby="dash-status">
            <h2 id="dash-status">{t("dashboard.byStatus")}</h2>
            <Bars
              max={statusMax}
              rows={d.byStatus.map((st) => ({
                key: st.status,
                label: <StatusBadge status={st.status} />,
                text: t(`status.${st.status}`),
                count: st.count,
              }))}
            />
          </section>
        </>
      )}
    </div>
  );
}

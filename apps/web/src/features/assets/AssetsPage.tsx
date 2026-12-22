import { assetStatuses } from "@geoassets/shared";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMe } from "../../app/auth.tsx";
import { useSearchParams } from "react-router";
import { Button } from "../../components/Button.tsx";
import { Alert, EmptyState, Skeleton } from "../../components/Feedback.tsx";
import { Field, Select, TextInput } from "../../components/Field.tsx";
import { StatusBadge } from "../../components/Status.tsx";
import { formatDate } from "../../shared/format.ts";
import { AssetDetails, type AssetDetail } from "./AssetDetails.tsx";
import { AssetForm } from "./AssetForm.tsx";
import type { Point } from "./assetForm.ts";
import { AssetList } from "./AssetList.tsx";
import { AssetMap } from "./AssetMap.tsx";
import { useAssets, useCategories, type AssetItem } from "./data.ts";
import { filterKeys, hasFilters, rangeInvalid, readFilters, type Filters } from "./filters.ts";
import s from "./assets.module.css";

/** D-03 / D-04 — F-08, F-09, F-10. */
export function AssetsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const applied = readFilters(params);
  const selectedId = params.get("asset") ?? undefined;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<"map" | "list">("map");
  const [query, setQuery] = useState(applied.q);
  const [range, setRange] = useState({ from: applied.from, to: applied.to });
  const assets = useAssets(applied);
  // PS §11: the page is "usable" when the current result set is in the list and all on the map.
  const [mapShows, setMapShows] = useState<AssetItem[] | null>(null);
  const categories = useCategories();
  const isAdmin = useMe().data?.role === "admin";
  // D-06: register (no asset) or edit (the asset as loaded); the point is placed on the map.
  const [form, setForm] = useState<{ asset?: AssetDetail } | null>(null);
  const [point, setPoint] = useState<Point | null>(null);
  const [pointError, setPointError] = useState(false);
  const pickPoint = (p: Point) => {
    setPoint(p);
    setPointError(false); // a moved pin is no longer the refused one
  };
  const openForm = (asset?: AssetDetail) => {
    setPoint(asset ? { latitude: asset.latitude, longitude: asset.longitude } : null);
    setPointError(false);
    setView("map"); // the point is picked on the map, also on a phone
    setForm({ asset });
    // Point first (DS §7): the map gets the focus, so Enter places the point at its centre.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".leaflet-container")?.focus());
  };

  const update = (patch: Partial<Filters> & { asset?: string }) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch))
          if (v) next.set(k, v);
          else next.delete(k);
        if (!("asset" in patch)) next.delete("asset");
        return next;
      },
      { replace: true },
    );

  // Search: 300 ms after the last keystroke (FD F-08).
  useEffect(() => {
    if (query === applied.q) return;
    const timer = setTimeout(() => update({ q: query }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce on the typed text only
  }, [query]);

  // Date range: applied only when valid (AC-10.7).
  const badRange = rangeInvalid(range);
  useEffect(() => {
    if (!badRange && (range.from !== applied.from || range.to !== applied.to)) update(range);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply when the typed range changes
  }, [range.from, range.to, badRange]);

  const clearAll = () => {
    setQuery("");
    setRange({ from: "", to: "" });
    setParams(new URLSearchParams(), { replace: true });
  };
  const select = (id: string) => update({ asset: id });

  const chips: { key: (typeof filterKeys)[number]; label: string }[] = [];
  if (applied.categoryId)
    chips.push({ key: "categoryId", label: categories.nameOf(applied.categoryId) });
  if (applied.status) chips.push({ key: "status", label: t(`status.${applied.status}`) });
  if (applied.from)
    chips.push({
      key: "from",
      label: t("assets.fromChip", { date: formatDate(`${applied.from}T12:00:00+03:00`) }),
    });
  if (applied.to)
    chips.push({
      key: "to",
      label: t("assets.toChip", { date: formatDate(`${applied.to}T12:00:00+03:00`) }),
    });
  const removeChip = (key: (typeof filterKeys)[number]) => {
    if (key === "from" || key === "to") setRange((r) => ({ ...r, [key]: "" }));
    update({ [key]: "" });
  };

  const items = assets.data?.items ?? [];
  const total = assets.data?.total ?? 0;

  return (
    <div
      className={s.page}
      data-view={view}
      data-form={form ? "true" : undefined}
      data-ready={assets.isSuccess && !assets.isFetching && mapShows === items ? "true" : undefined}
    >
      <div className={s.toolbar}>
        <div className={s.search}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="#4a5866" strokeWidth="2" />
            <path d="M15.5 15.5 21 21" stroke="#4a5866" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <TextInput
            type="search"
            aria-label={t("assets.search")}
            placeholder={t("assets.searchPh")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            dir="auto"
          />
        </div>
        <Button
          aria-expanded={filtersOpen}
          aria-controls="asset-filters"
          onClick={() => setFiltersOpen((o) => !o)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M4 6h16M7 12h10M10 18h4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          {t("assets.filters")}
        </Button>
        <div className={s.chips}>
          {chips.map((c) => (
            <span key={c.key} className={s.chip}>
              {c.label}
              <button
                type="button"
                aria-label={t("assets.removeFilter", { label: c.label })}
                onClick={() => removeChip(c.key)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <span className={s.count} data-testid="result-count" aria-live="polite">
          {t("assets.results", { count: total })}
        </span>
        {hasFilters(applied) && (
          <Button variant="text" onClick={clearAll}>
            {t("assets.clearFilters")}
          </Button>
        )}
        {isAdmin && (
          <Button variant="primary" onClick={() => openForm()} disabled={Boolean(form)}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            {t("form.register")}
          </Button>
        )}
        <Button
          className={s.viewToggle}
          aria-pressed={view === "list"}
          onClick={() => setView((v) => (v === "map" ? "list" : "map"))}
        >
          {view === "map" ? t("assets.list") : t("assets.map")}
        </Button>
      </div>

      <div id="asset-filters" className={s.filters} hidden={!filtersOpen}>
        <Field label={t("assets.category")}>
          {(p) => (
            <Select
              {...p}
              value={applied.categoryId}
              onChange={(e) => update({ categoryId: e.target.value })}
            >
              <option value="">{t("assets.all")}</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {categories.nameOf(c.id)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("assets.status")}>
          {(p) => (
            <Select
              {...p}
              value={applied.status}
              onChange={(e) => update({ status: e.target.value as Filters["status"] })}
            >
              <option value="">{t("assets.all")}</option>
              {assetStatuses.map((st) => (
                <option key={st} value={st}>
                  {t(`status.${st}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("assets.regFrom")}>
          {(p) => (
            <TextInput
              {...p}
              type="date"
              value={range.from}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
            />
          )}
        </Field>
        <Field
          label={t("assets.regTo")}
          error={badRange ? t("errors.invalid_date_range") : undefined}
        >
          {(p) => (
            <TextInput
              {...p}
              type="date"
              value={range.to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            />
          )}
        </Field>
      </div>

      <section className={s.list} aria-label={t("assets.listLabel")}>
        {assets.isPending ? (
          <Skeleton rows={5} label={t("common.loading")} />
        ) : assets.isError ? (
          <Alert kind="err" title={t("states.loadFailed")}>
            {t("states.loadFailedHint")}{" "}
            <Button variant="text" onClick={() => void assets.refetch()}>
              {t("common.retry")}
            </Button>
          </Alert>
        ) : items.length === 0 ? (
          hasFilters(applied) ? (
            <EmptyState
              title={t("assets.noResults")}
              hint={t("assets.noResultsHint")}
              action={<Button onClick={clearAll}>{t("assets.clearFilters")}</Button>}
            />
          ) : (
            <EmptyState title={t("assets.noAssets")} hint={t("assets.noAssetsHint")} />
          )
        ) : (
          <AssetList
            items={items}
            selectedId={selectedId}
            onSelect={select}
            categoryName={categories.nameOf}
          />
        )}
      </section>

      <div className={s.mapWrap}>
        <AssetMap
          items={items}
          selectedId={form ? undefined : selectedId}
          onSelect={form ? () => {} : select}
          onReady={setMapShows}
          pick={
            form
              ? {
                  point,
                  error: pointError,
                  onPick: pickPoint,
                }
              : undefined
          }
        />
        {!form && !assets.isPending && items.length === 0 && hasFilters(applied) && (
          <div className={s.mapEmpty}>
            <EmptyState
              title={t("assets.noResults")}
              hint={t("assets.noResultsHint")}
              action={<Button onClick={clearAll}>{t("assets.clearFilters")}</Button>}
            />
          </div>
        )}
        <section className={s.legend} aria-labelledby="legend-title">
          <h2 id="legend-title">{t("status.legend")}</h2>
          {assetStatuses.map((st) => (
            <StatusBadge key={st} status={st} />
          ))}
        </section>
      </div>
      {form ? (
        <AssetForm
          key={form.asset?.id ?? "new"}
          asset={form.asset}
          point={point}
          categories={categories.data ?? []}
          categoryName={categories.nameOf}
          onPointError={setPointError}
          onLocate={pickPoint}
          onClose={() => setForm(null)}
          onSaved={(id) => {
            setForm(null);
            update({ asset: id });
          }}
        />
      ) : (
        selectedId && (
          <AssetDetails
            key={selectedId}
            id={selectedId}
            categoryName={categories.nameOf}
            onClose={() => update({ asset: "" })}
            onEdit={(asset) => openForm(asset)}
          />
        )
      )}
    </div>
  );
}

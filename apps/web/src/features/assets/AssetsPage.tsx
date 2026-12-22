import { assetStatuses } from "@geoassets/shared";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMe } from "../../app/auth.tsx";
import { useSearchParams } from "react-router";
import { Button } from "../../components/Button.tsx";
import { DateField } from "../../components/DateField.tsx";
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
import { draftFor, dropDraft, type Draft } from "./draft.ts";
import {
  filterKeys,
  hasFilters,
  hiding,
  rangeInvalid,
  readFilters,
  type Filters,
} from "./filters.ts";
import s from "./assets.module.css";

const NO_ASSETS: AssetItem[] = []; // one array: a new one on every render restarts the map (B-51)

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
  const me = useMe().data;
  const isAdmin = me?.role === "admin";
  // D-06: register (no asset) or edit (the asset as loaded); the point is placed on the map.
  const [opened, setForm] = useState<{ asset?: AssetDetail; draft?: Draft } | null>(() => {
    const draft = isAdmin ? draftFor(me.id) : null; // the form that was open when the session ended
    return draft && { asset: draft.asset, draft };
  });
  const form = isAdmin ? opened : null; // the role can change while the form is open (B-47)
  const [point, setPoint] = useState<Point | null>(form?.draft?.values.point ?? null);
  useEffect(dropDraft, []);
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

  // B-52: the search timer must add to the address as it is when the timer fires.
  const latestUpdate = useRef(update);
  useEffect(() => {
    latestUpdate.current = update;
  });

  // B-53: the address can also change from outside, for example the Assets link. `sent` is what this
  // page wrote itself; anything else is copied into the search box and the date fields.
  const sent = useRef({ q: applied.q, from: applied.from, to: applied.to });
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [cleared, setCleared] = useState(0); // starts the date fields again, also a refused text
  useEffect(() => {
    if (applied.q === sent.current.q) return;
    clearTimeout(searchTimer.current); // the new address replaces a search that was still waiting
    sent.current.q = applied.q;
    setQuery(applied.q);
  }, [applied.q]);
  useEffect(() => {
    if (applied.from === sent.current.from && applied.to === sent.current.to) return;
    sent.current.from = applied.from;
    sent.current.to = applied.to;
    setRange({ from: applied.from, to: applied.to });
    setCleared((n) => n + 1);
  }, [applied.from, applied.to]);

  // Search: 300 ms after the last keystroke (FD F-08).
  useEffect(() => {
    if (query === applied.q) return;
    searchTimer.current = setTimeout(() => {
      sent.current.q = query;
      latestUpdate.current({ q: query });
    }, 300);
    return () => clearTimeout(searchTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce on the typed text only
  }, [query]);

  // Date range: applied only when valid (AC-10.7).
  const badRange = rangeInvalid(range);
  useEffect(() => {
    if (badRange || (range.from === applied.from && range.to === applied.to)) return;
    Object.assign(sent.current, range);
    update(range);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply when the typed range changes
  }, [range.from, range.to, badRange]);

  const clearAll = () => {
    setCleared((n) => n + 1);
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

  const items = assets.data?.items ?? NO_ASSETS;
  const total = assets.data?.total ?? 0;
  // In the list, and on the phone's map as well, where the list is hidden (B-56).
  const loadError = (
    <Alert kind="err" title={t("states.loadFailed")}>
      {t("states.loadFailedHint")}{" "}
      <Button variant="text" onClick={() => void assets.refetch()}>
        {t("common.retry")}
      </Button>
    </Alert>
  );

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
        <DateField
          key={`from-${cleared}`}
          label={t("assets.regFrom")}
          value={range.from}
          onChange={(from) => setRange((r) => ({ ...r, from }))}
        />
        <DateField
          key={`to-${cleared}`}
          label={t("assets.regTo")}
          value={range.to}
          onChange={(to) => setRange((r) => ({ ...r, to }))}
          error={badRange ? t("errors.invalid_date_range") : undefined}
        />
      </div>

      <section className={s.list} aria-label={t("assets.listLabel")}>
        {assets.isPending ? (
          <Skeleton rows={5} label={t("common.loading")} />
        ) : assets.isError ? (
          loadError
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
        {!form && assets.isError && <div className={s.mapEmpty}>{loadError}</div>}
        {!form && assets.isSuccess && items.length === 0 && hasFilters(applied) && (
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
          draft={form.draft}
          point={point}
          categories={categories.data ?? []}
          categoryName={categories.nameOf}
          onPointError={setPointError}
          onLocate={pickPoint}
          onClose={() => setForm(null)}
          onSaved={(saved) => {
            // A new asset must be visible on the map: filters that would hide it are removed (B-57).
            const off = form.asset ? [] : hiding(applied, saved);
            setForm(null);
            update({ ...Object.fromEntries(off.map((k) => [k, ""])), asset: saved.id });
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

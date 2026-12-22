import { MAX_CATEGORY_NAME_LENGTH } from "@geoassets/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../app/api.ts";
import { Button } from "../../components/Button.tsx";
import { Alert, EmptyState, Skeleton } from "../../components/Feedback.tsx";
import { Field, TextInput } from "../../components/Field.tsx";
import { useToast } from "../../components/Toast.tsx";
import { ApiError } from "../../shared/api.ts";
import { codePoints } from "../assets/assetForm.ts";
import { errorText } from "../../shared/errors.ts";
import { formatNumber } from "../../shared/format.ts";
import { useCategories, type Category } from "../assets/data.ts";
import s from "./categories.module.css";

type Editing = { id: string; version: number } | null;
type Errors = Partial<Record<"nameAr" | "nameEn", string>>; // text keys

/** D-10 — F-03 (AC-03.1–03.7, BRL-15, BRL-16): add / rename inline; delete only when unused. */
export function CategoriesPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const categories = useCategories();
  const [editing, setEditing] = useState<Editing>(null);
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<unknown>(null); // shown in the language of the page (B-61)
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState("");
  const arRef = useRef<HTMLInputElement>(null);
  const enRef = useRef<HTMLInputElement>(null);

  const refresh = () => {
    // Category names are shown with assets, in filters and on the dashboard (AC-03.1, AC-03.6).
    for (const key of ["categories", "assets", "asset", "dashboard"])
      void queryClient.invalidateQueries({ queryKey: [key] });
  };
  const reset = () => {
    setEditing(null);
    setNameAr("");
    setNameEn("");
    setErrors({});
    setFailure(null);
    setConflict(false);
  };
  const focusFirst = (e: Errors) => (e.nameAr ? arRef : enRef).current?.focus();

  const startEdit = (c: Category) => {
    reset();
    setEditing({ id: c.id, version: c.version });
    setNameAr(c.nameAr);
    setNameEn(c.nameEn);
    arRef.current?.focus();
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const body = { nameAr: nameAr.trim(), nameEn: nameEn.trim() };
    const required: Errors = {};
    for (const k of ["nameAr", "nameEn"] as const) {
      if (!body[k]) required[k] = "common.required";
      else if (codePoints(body[k]) > MAX_CATEGORY_NAME_LENGTH) required[k] = "form.maxName";
    }
    setErrors(required);
    setFailure(null);
    if (required.nameAr || required.nameEn) return focusFirst(required);
    setSaving(true);
    try {
      if (editing) {
        await api(`/api/categories/${editing.id}`, {
          method: "PATCH",
          json: { ...body, version: editing.version },
        });
      } else {
        await api("/api/categories", { method: "POST", json: body });
      }
      toast(t("categories.saved"));
      reset();
      refresh();
    } catch (err) {
      await onError(err);
    } finally {
      setSaving(false);
    }
  }

  async function onError(err: unknown) {
    if (!(err instanceof ApiError)) return setFailure(err);
    if (err.code === "name_ar_taken" || err.code === "name_en_taken") {
      const list = (err.body.errors as { field: string; code: string }[] | undefined) ?? [
        { field: err.code === "name_ar_taken" ? "nameAr" : "nameEn", code: err.code },
      ];
      const next: Errors = {};
      for (const fe of list) next[fe.field as keyof Errors] = `errors.${fe.code}`;
      setErrors(next);
      return focusFirst(next);
    }
    if (err.code === "version_conflict" && editing) {
      // DEC-80: the input stays; the table is reloaded so the current data is visible, and the next
      // save is checked against the version now shown.
      const fresh = await categories.refetch();
      const current = fresh.data?.find((c) => c.id === editing.id);
      if (current) {
        setEditing({ id: current.id, version: current.version });
        setConflict(true);
        return;
      }
    }
    setFailure(err);
  }

  async function onDelete(c: Category) {
    setDeleting(c.id);
    try {
      await api(`/api/categories/${c.id}`, { method: "DELETE" });
      toast(t("categories.deleted"));
      if (editing?.id === c.id) reset();
      refresh();
    } catch (err) {
      setFailure(err);
      refresh();
    } finally {
      setDeleting("");
    }
  }

  const list = categories.data ?? [];
  return (
    <div className={s.page}>
      <h1>{t("categories.title")}</h1>
      <p className={s.sub}>{t("categories.sub")}</p>

      <section className={s.sect} aria-labelledby="cat-form">
        <h2 id="cat-form">{editing ? t("categories.editTitle") : t("categories.add")}</h2>
        <form className={s.form} onSubmit={(e) => void onSubmit(e)} noValidate>
          {conflict && (
            <div className={s.formAlert}>
              <Alert kind="warn" title={t("categories.conflictT")}>
                <p style={{ margin: 0 }}>{t("errors.version_conflict")}</p>
                <p style={{ margin: "6px 0 0" }}>{t("categories.conflictHint")}</p>
              </Alert>
            </div>
          )}
          <Field label={`${t("categories.nameAr")} *`} error={errors.nameAr && t(errors.nameAr)}>
            {(p) => (
              <TextInput
                {...p}
                ref={arRef}
                dir="rtl"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
              />
            )}
          </Field>
          <Field label={`${t("categories.nameEn")} *`} error={errors.nameEn && t(errors.nameEn)}>
            {(p) => (
              <TextInput
                {...p}
                ref={enRef}
                dir="ltr"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
              />
            )}
          </Field>
          {failure !== null && (
            <div className={s.formAlert}>
              <Alert kind="err">{errorText(t, failure)}</Alert>
            </div>
          )}
          <div className={s.formActions}>
            <Button type="submit" variant="primary" loading={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
            {editing && (
              <Button onClick={reset} disabled={saving}>
                {t("common.cancel")}
              </Button>
            )}
          </div>
        </form>
      </section>

      <section className={s.sect} aria-label={t("categories.title")}>
        {categories.isPending && <Skeleton rows={3} label={t("common.loading")} />}
        {categories.isError && (
          <Alert kind="err" title={t("states.loadFailed")}>
            <Button variant="text" onClick={() => void categories.refetch()}>
              {t("common.retry")}
            </Button>
          </Alert>
        )}
        {categories.isSuccess && list.length === 0 && <EmptyState title={t("categories.empty")} />}
        {list.length > 0 && (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">{t("categories.nameAr")}</th>
                  <th scope="col">{t("categories.nameEn")}</th>
                  <th scope="col">{t("categories.assets")}</th>
                  <th scope="col">{t("categories.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((c) => {
                  const reasonId = `in-use-${c.id}`;
                  return (
                    <tr key={c.id}>
                      {/* <bdi>: the name keeps its own direction, the cell follows the page. */}
                      <td data-label={t("categories.nameAr")}>
                        <bdi dir="rtl">{c.nameAr}</bdi>
                      </td>
                      <td data-label={t("categories.nameEn")}>
                        <bdi dir="ltr">{c.nameEn}</bdi>
                      </td>
                      <td className={s.num} data-label={t("categories.assets")}>
                        {formatNumber(c.activeAssetCount)}
                      </td>
                      <td>
                        <div className={s.actions}>
                          <Button disabled={saving} onClick={() => startEdit(c)}>
                            {t("common.edit")}
                          </Button>
                          <Button
                            variant="danger"
                            disabled={c.inUse}
                            loading={deleting === c.id}
                            aria-describedby={c.inUse ? reasonId : undefined}
                            onClick={() => void onDelete(c)}
                          >
                            {t("common.delete")}
                          </Button>
                        </div>
                        {c.inUse && (
                          <span id={reasonId} className={s.reason}>
                            {t("categories.inUse")}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

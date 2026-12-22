import { assetStatuses, MAX_NOTES_LENGTH } from "@geoassets/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../app/api.ts";
import { currentUserId } from "../../app/session.ts";
import { Button } from "../../components/Button.tsx";
import { Alert } from "../../components/Feedback.tsx";
import { Field, Select, TextArea, TextInput } from "../../components/Field.tsx";
import { StatusBadge } from "../../components/Status.tsx";
import { useToast } from "../../components/Toast.tsx";
import { ApiError } from "../../shared/api.ts";
import { errorText } from "../../shared/errors.ts";
import { formatDate } from "../../shared/format.ts";
import type { AssetDetail } from "./AssetDetails.tsx";
import {
  codePoints,
  createData,
  emptyValues,
  fieldOf,
  nearbyKey,
  ownChanges,
  roundPoint,
  validate,
  valuesFrom,
  type FieldErrors,
  type FieldKey,
  type FormValues,
  type Point,
} from "./assetForm.ts";
import type { Category } from "./data.ts";
import { setLiveDraft, type Draft } from "./draft.ts";
import s from "./assets.module.css";

/** A photo was chosen in an earlier attempt, so having none now means that the user removed it. */
const wasSent = (attempts: FormValues[]) => attempts.some((x) => x.photo);

type Nearby = {
  id: string;
  number: number;
  name: string;
  status: AssetDetail["status"];
  distanceM: number;
};

const fmt = new Intl.NumberFormat("en-US");
type GpsFailure = "denied" | "timeout" | "unavailable";

/**
 * D-06 register / edit, D-07 nearby warning, D-12 save states — F-04, F-05, F-06 (FD F-04–F-06).
 * The point is placed on the map (owned by the page); everything else lives here.
 */
export function AssetForm({
  asset,
  draft,
  point,
  categories,
  categoryName,
  onPointError,
  onLocate,
  onClose,
  onSaved,
}: {
  asset?: AssetDetail;
  /** The input of a form that was open when the session ended (B-50). */
  draft?: Draft;
  point: Point | null;
  categories: Category[];
  categoryName: (id: string) => string;
  onPointError: (invalid: boolean) => void;
  /** F-14: a point from the device location, placed like a map pick (still movable). */
  onLocate: (p: Point) => void;
  onClose: () => void;
  onSaved: (saved: AssetDetail) => void;
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  // BRL-20: one key per opened form, reused by every retry of this registration.
  const [idempotencyKey] = useState(() => draft?.idempotencyKey ?? crypto.randomUUID());
  const [values, setValues] = useState<FormValues>(
    () => draft?.values ?? (asset ? valuesFrom(asset) : emptyValues()),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [nearby, setNearby] = useState<{ key: string; items: Nearby[] } | null>(null);
  const [current, setCurrent] = useState<AssetDetail | null>(null); // after a version conflict
  const [showCurrent, setShowCurrent] = useState(false);
  const [saving, setSaving] = useState(false);
  // The error on the point belongs to the point it was given for; moving the point hides it.
  const pointKey = `${point?.latitude}|${point?.longitude}`;
  const [pointErrorKey, setPointErrorKey] = useState<string | null>(null);
  const pointError = errors.point && pointErrorKey === pointKey ? errors.point : undefined;

  // F-14 device location (FD F-14). The accuracy describes only the point it came with, and a
  // failure message stays until a point is placed another way (AC-14.3).
  const [locating, setLocating] = useState(false);
  const [gpsFix, setGpsFix] = useState<{ key: string; accuracy: number } | null>(null);
  const [gpsError, setGpsError] = useState<{ key: string; code: GpsFailure } | null>(null);
  const accuracy = gpsFix?.key === pointKey ? gpsFix.accuracy : null;
  const gpsFailure = gpsError?.key === pointKey ? gpsError.code : null;
  // B-31: an answer that arrives after this form was closed must not move the next form's point.
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => void (open.current = false);
  }, []);
  const locate = () => {
    const geo = navigator.geolocation as Geolocation | undefined;
    setGpsError(null);
    if (!geo) return setGpsError({ key: pointKey, code: "unavailable" });
    setLocating(true);
    geo.getCurrentPosition(
      (pos) => {
        if (!open.current) return;
        setLocating(false);
        const p = roundPoint(pos.coords.latitude, pos.coords.longitude);
        setGpsFix({ key: `${p.latitude}|${p.longitude}`, accuracy: pos.coords.accuracy });
        onLocate(p);
      },
      (e) => {
        setLocating(false);
        const code =
          e.code === e.PERMISSION_DENIED
            ? "denied"
            : e.code === e.TIMEOUT
              ? "timeout"
              : "unavailable";
        setGpsError({ key: pointKey, code });
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 }, // TECH_SPEC §8
    );
  };
  // F-15: the camera input (phones); the normal file input stays (AC-15.1).
  const cameraRef = useRef<HTMLInputElement>(null);
  const choosePhoto = (file: File | null) => {
    set("photo", file);
    set("removePhoto", false);
  };

  const v: FormValues = { ...values, point };
  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // Photo preview for a newly chosen file; the object URL is released when the file changes.
  const preview = useMemo(
    () => (values.photo ? URL.createObjectURL(values.photo) : null),
    [values.photo],
  );
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  // DS §7: focus goes to the first field with an error, once per refused save: correcting one field
  // also changes `errors` and must not move the cursor (B-32).
  const [refusals, setRefusals] = useState(0);
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refusals]);
  const showErrors = (next: FieldErrors) => {
    setErrors(next);
    setRefusals((n) => n + 1);
  };

  // R-03: a warning belongs to the category and point it was given for; after a change it is gone
  // for good, and only a new save checks again (B-36).
  if (nearby && nearby.key !== nearbyKey(v)) setNearby(null);
  const warning = nearby?.items ?? null;

  // B-33, B-44: what the form started from and what every attempt sent; their answers may be lost.
  const [sent] = useState<FormValues[]>(
    () =>
      draft?.sent ??
      (asset
        ? [
            {
              ...valuesFrom(asset),
              point: { latitude: asset.latitude, longitude: asset.longitude },
            },
          ]
        : []),
  );
  // B-44: an earlier attempt registered the asset, and it was edited since: saving is an edit now.
  const [registered, setRegistered] = useState(false);

  // B-50: the form reports its input, so it can be given back if the session ends.
  const [userId] = useState(() => currentUserId(queryClient));
  useEffect(() => {
    if (userId) setLiveDraft({ userId, asset, values: v, idempotencyKey, sent });
  });
  useEffect(() => () => setLiveDraft(null), []);
  /** B-45: false once this browser is signed in as someone else, or signed out. */
  const sameUser = () => currentUserId(queryClient) === userId;

  /**
   * Registers the asset. A retry gets the asset that an earlier attempt already stored (ADR-009 §2).
   * What the user changed since then is saved on that asset (B-33), but when it has been edited
   * meanwhile, the user sees that first and decides, as in any other edit (B-44, DEC-80).
   */
  async function register(acknowledged?: string[]): Promise<AssetDetail | null> {
    const earlier = [...sent];
    sent.push(v);
    const form = new FormData();
    form.append("data", JSON.stringify(createData(v, acknowledged)));
    if (v.photo) form.append("photo", v.photo);
    let status = 0;
    const { asset: stored } = await api<{ asset: AssetDetail }>("/api/assets", {
      method: "POST",
      form,
      headers: { "Idempotency-Key": idempotencyKey },
      onStatus: (s) => (status = s),
    }).catch((e: unknown) => {
      // These two are answered only when no attempt is stored: nothing to compare with later.
      if (e instanceof ApiError && ["nearby_assets", "outside_boundary"].includes(e.code))
        sent.length = 0;
      throw e;
    });
    if (status === 201) return stored; // this attempt registered it
    const own = ownChanges(
      stored,
      earlier,
      { ...v, removePhoto: !v.photo && wasSent(earlier) },
      acknowledged,
    );
    if (own.isEmpty) return stored;
    if (stored.version === 1) return patch(stored.id, own.data, own.photo);
    setRegistered(true);
    setCurrent(stored);
    return null;
  }

  /** Saves this user's changes on `base`, the newest version the form knows. */
  function edit(base: AssetDetail, acknowledged?: string[]) {
    const earlier = [...sent];
    sent.push(v);
    const removePhoto = asset ? v.removePhoto : !v.photo && wasSent(earlier);
    const own = ownChanges(base, earlier, { ...v, removePhoto }, acknowledged);
    return patch(base.id, own.data, own.photo);
  }

  async function patch(id: string, data: Record<string, unknown>, photo: File | null) {
    if (!sameUser()) throw new ApiError(401, "unauthenticated");
    const form = new FormData();
    form.append("data", JSON.stringify(data));
    if (photo) form.append("photo", photo);
    return (await api<{ asset: AssetDetail }>(`/api/assets/${id}`, { method: "PATCH", form }))
      .asset;
  }

  async function save(acknowledged?: string[]) {
    const found = validate(v);
    if (Object.values(found).some(Boolean)) {
      showErrors(found);
      setPointErrorKey(pointKey);
      onPointError(Boolean(found.point));
      return;
    }
    setSaving(true);
    setFailure(null);
    try {
      const base = asset || registered ? (current ?? asset) : undefined;
      const saved = await (base ? edit(base, acknowledged) : register(acknowledged));
      if (!saved || !sameUser()) return;
      toast(t("form.saved"));
      for (const key of ["assets", "dashboard", "categories"])
        void queryClient.invalidateQueries({ queryKey: [key] });
      queryClient.setQueryData(["asset", saved.id], saved);
      onSaved(saved);
    } catch (e) {
      handleError(e);
    } finally {
      setSaving(false);
    }
  }

  function handleError(e: unknown) {
    if (!(e instanceof ApiError)) return setFailure(errorText(t, e));
    const body = e.body as {
      nearby?: Nearby[];
      current?: AssetDetail;
      errors?: { field: string; code: string }[];
    };
    if (e.code === "nearby_assets" && body.nearby) {
      setNearby({ key: nearbyKey(v), items: body.nearby });
    } else if (e.code === "version_conflict" && body.current) {
      setCurrent(body.current);
      setShowCurrent(false);
    } else if (e.code === "outside_boundary") {
      showErrors({ point: "errors.outside_boundary" });
      setPointErrorKey(pointKey);
      onPointError(true);
    } else if (e.code === "photo_too_large" || e.code === "photo_type") {
      showErrors({ photo: `errors.${e.code}` });
    } else if (e.status === 422 && body.errors?.length) {
      const next: FieldErrors = {};
      for (const fe of body.errors) {
        const key = fieldOf(fe.field);
        if (key) next[key] = "form.invalid";
      }
      showErrors(next);
      setFailure(errorText(t, e));
    } else {
      setFailure(errorText(t, e)); // network, 5xx, 410, 404 …: the input stays (D-12)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!saving) void save();
  };
  const err = (key: FieldKey) => (errors[key] ? t(errors[key]) : undefined);
  const notesLength = codePoints(values.notes);

  return (
    <section className={`${s.panel} ${s.formPanel}`} aria-labelledby="form-title">
      <div className={s.panelHead}>
        <h2 id="form-title">{asset ? t("form.editAsset") : t("form.newAsset")}</h2>
      </div>
      <form ref={formRef} className={s.formBody} onSubmit={onSubmit} noValidate>
        <div className={s.panelBody}>
          {asset && (
            <dl className={s.kv} style={{ marginBlockEnd: 14 }}>
              <dt>{t("details.number")}</dt>
              <dd className="num">{asset.number}</dd>
              <dt>{t("details.regDate")}</dt>
              <dd className="num">{formatDate(asset.registeredAt)}</dd>
            </dl>
          )}

          <div className={s.pointBox}>
            <span className={s.pointLabel}>{t("details.location")}</span>
            <span
              data-testid="point"
              className="num"
              dir={point ? "ltr" : undefined}
              aria-live="polite"
            >
              {point
                ? `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`
                : t("form.pointNone")}
            </span>
            <span className={s.pointHint}>{point ? t("form.pickDone") : t("form.pickHint")}</span>
            {accuracy !== null && (
              <span className={s.pointHint} data-testid="gps-accuracy">
                {t("form.gpsAccuracy", { accuracy: fmt.format(Math.round(accuracy)) })}
              </span>
            )}
            {gpsFailure && (
              <span className={s.pointError} data-testid="gps-error" role="alert">
                {t(`form.gps_${gpsFailure}`)}
              </span>
            )}
            <Button type="button" className={s.gpsBtn} onClick={locate} loading={locating}>
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" fill="currentColor" />
                <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
              {locating ? t("form.locating") : t("form.useGps")}
            </Button>
            {pointError && (
              <span className={s.pointError} data-testid="point-error" role="alert">
                {t(pointError)}
              </span>
            )}
          </div>

          {failure && (
            <Alert kind="err" title={t("form.failT")}>
              {failure}
            </Alert>
          )}

          {current && (
            <Alert kind="warn" title={t("form.conflictT")}>
              <p style={{ margin: "0 0 8px" }}>{t("form.conflictB")}</p>
              {showCurrent ? (
                <dl className={s.kv} data-testid="current-data">
                  <dt>{t("details.name")}</dt>
                  <dd dir="auto">{current.name}</dd>
                  <dt>{t("details.category")}</dt>
                  <dd>{categoryName(current.categoryId)}</dd>
                  <dt>{t("details.status")}</dt>
                  <dd>
                    <StatusBadge status={current.status} />
                  </dd>
                  <dt>{t("details.location")}</dt>
                  <dd className="num" dir="ltr" style={{ textAlign: "start" }}>
                    {`${current.latitude.toFixed(6)}, ${current.longitude.toFixed(6)}`}
                  </dd>
                  <dt>{t("details.notes")}</dt>
                  <dd dir="auto" style={{ whiteSpace: "pre-wrap" }}>
                    {current.notes || "—"}
                  </dd>
                </dl>
              ) : (
                <Button variant="text" onClick={() => setShowCurrent(true)}>
                  {t("form.showCurrent")}
                </Button>
              )}
              {showCurrent && <p style={{ margin: "8px 0 0" }}>{t("form.retryHint")}</p>}
            </Alert>
          )}

          <Field label={t("details.name")} error={err("name")}>
            {(p) => (
              <TextInput
                {...p}
                name="name"
                dir="auto"
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("details.category")} error={err("categoryId")}>
            {(p) => (
              <Select
                {...p}
                name="categoryId"
                value={values.categoryId}
                onChange={(e) => set("categoryId", e.target.value)}
              >
                <option value="">{t("common.choose")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryName(c.id)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t("details.status")} error={err("status")}>
            {(p) => (
              <Select
                {...p}
                name="status"
                value={values.status}
                onChange={(e) => set("status", e.target.value as FormValues["status"])}
              >
                <option value="">{t("common.choose")}</option>
                {assetStatuses.map((st) => (
                  <option key={st} value={st}>
                    {t(`status.${st}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t("details.photo")} error={err("photo")} hint={t("form.photoHint")}>
            {(p) => (
              <input
                {...p}
                type="file"
                name="photo"
                accept="image/jpeg,image/png"
                className={s.fileInput}
                onChange={(e) => choosePhoto(e.target.files?.[0] ?? null)}
              />
            )}
          </Field>
          <Button type="button" className={s.cameraBtn} onClick={() => cameraRef.current?.click()}>
            {t("form.camera")}
          </Button>
          <input
            ref={cameraRef}
            type="file"
            accept="image/jpeg,image/png"
            capture="environment"
            hidden
            tabIndex={-1}
            onChange={(e) => choosePhoto(e.target.files?.[0] ?? null)}
          />
          {(preview || (asset?.hasPhoto && !values.removePhoto)) && (
            <div className={s.formPhoto}>
              <img
                src={preview ?? `/api/assets/${asset!.id}/photo?v=${asset!.version}`}
                alt={
                  preview
                    ? t("form.photoPreview")
                    : t("details.photoAlt", { number: asset!.number })
                }
              />
              <Button
                variant="text"
                onClick={() => {
                  if (preview) {
                    set("photo", null);
                    const input =
                      formRef.current?.querySelector<HTMLInputElement>('input[type="file"]');
                    if (input) input.value = "";
                  } else set("removePhoto", true);
                }}
              >
                {t("form.removePhoto")}
              </Button>
            </div>
          )}
          <Field
            label={t("details.notes")}
            error={err("notes")}
            hint={`${fmt.format(notesLength)} / ${fmt.format(MAX_NOTES_LENGTH)}`}
          >
            {(p) => (
              <TextArea
                {...p}
                name="notes"
                dir="auto"
                value={values.notes}
                onChange={(e) => set("notes", e.target.value)}
              />
            )}
          </Field>

          {warning && (
            <div ref={(el) => el?.scrollIntoView({ block: "nearest" })}>
              <Alert kind="warn" title={t("form.nearT")}>
                <p style={{ margin: "0 0 8px" }}>{t("form.nearB")}</p>
                <ul className={s.nearList}>
                  {warning.map((n) => (
                    <li key={n.id}>
                      <span className="num">{n.number}</span>
                      <span dir="auto">{n.name}</span>
                      <StatusBadge status={n.status} />
                      <span className="num">
                        {t("form.distance", { distance: n.distanceM.toFixed(1) })}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className={s.nearActions}>
                  <Button onClick={() => setNearby(null)}>{t("form.back")}</Button>
                  <Button
                    variant="primary"
                    loading={saving}
                    onClick={() => void save(warning.map((n) => n.id))}
                  >
                    {t("form.saveAnyway")}
                  </Button>
                </div>
              </Alert>
            </div>
          )}
        </div>
        <div className={s.panelFoot}>
          <Button type="submit" variant="primary" loading={saving}>
            {saving ? t("common.saving") : t("common.save")}
          </Button>
          <Button onClick={onClose} disabled={saving}>
            {t("common.cancel")}
          </Button>
        </div>
      </form>
    </section>
  );
}

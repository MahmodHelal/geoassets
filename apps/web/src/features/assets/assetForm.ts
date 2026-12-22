import {
  MAX_ASSET_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_PHOTO_BYTES,
  type AssetStatus,
} from "@geoassets/shared";
import type { AssetDetail } from "./AssetDetails.tsx";

/** D-06 form state (FD F-04, F-06). Coordinates are kept as numbers with 6 decimals (≈ 0.1 m). */
export type Point = { latitude: number; longitude: number };
export type FormValues = {
  point: Point | null;
  name: string;
  categoryId: string;
  status: AssetStatus | "";
  notes: string;
  photo: File | null;
  removePhoto: boolean;
};
export type FieldKey = "point" | "name" | "categoryId" | "status" | "notes" | "photo";
/** A message key per field (i18n), or undefined. */
export type FieldErrors = Partial<Record<FieldKey, string>>;

export const emptyValues = (): FormValues => ({
  point: null,
  name: "",
  categoryId: "",
  status: "",
  notes: "",
  photo: null,
  removePhoto: false,
});

export const valuesFrom = (a: AssetDetail): FormValues => ({
  point: { latitude: a.latitude, longitude: a.longitude },
  name: a.name,
  categoryId: a.categoryId,
  status: a.status,
  notes: a.notes ?? "",
  photo: null,
  removePhoto: false,
});

/** Six decimals keep the value inside the API's 7-decimal rule and well under 1 m. */
export const roundPoint = (latitude: number, longitude: number): Point => ({
  latitude: Number(latitude.toFixed(6)),
  longitude: Number(longitude.toFixed(6)),
});

/** Same limits as the shared schema (BA §14): length in code points, name trimmed. */
export const codePoints = (s: string) => [...s].length;
const photoTypes = ["image/jpeg", "image/png"];

export function validate(v: FormValues): FieldErrors {
  const e: FieldErrors = {};
  if (!v.point) e.point = "form.pointRequired";
  const name = v.name.trim();
  if (!name) e.name = "common.required";
  else if (codePoints(name) > MAX_ASSET_NAME_LENGTH) e.name = "form.maxName";
  if (!v.categoryId) e.categoryId = "common.required";
  if (!v.status) e.status = "common.required";
  if (codePoints(v.notes) > MAX_NOTES_LENGTH) e.notes = "form.maxNotes";
  if (v.photo) {
    if (v.photo.size > MAX_PHOTO_BYTES) e.photo = "errors.photo_too_large";
    // The server checks the content; this only catches an obviously wrong file early.
    else if (v.photo.type && !photoTypes.includes(v.photo.type)) e.photo = "errors.photo_type";
  }
  return e;
}

/** POST data (PS §5.2). */
export function createData(v: FormValues, acknowledgedNearbyIds?: string[]) {
  const notes = v.notes.trim() ? v.notes : undefined;
  return {
    name: v.name.trim(),
    categoryId: v.categoryId,
    status: v.status,
    latitude: v.point!.latitude,
    longitude: v.point!.longitude,
    ...(notes !== undefined ? { notes } : {}),
    ...(acknowledgedNearbyIds ? { acknowledgedNearbyIds } : {}),
  };
}

/**
 * PATCH data (PS §5.3): only the fields that differ from the version being edited, so a save after
 * a conflict does not undo another user's change to a field this user did not touch (DEC-80).
 */
export function patchData(
  base: AssetDetail,
  v: FormValues,
  version: number,
  acknowledgedNearbyIds?: string[],
) {
  const d: Record<string, unknown> = { version };
  const name = v.name.trim();
  if (name !== base.name) d.name = name;
  if (v.categoryId !== base.categoryId) d.categoryId = v.categoryId;
  if (v.status !== base.status) d.status = v.status;
  if (v.point && (v.point.latitude !== base.latitude || v.point.longitude !== base.longitude)) {
    d.latitude = v.point.latitude;
    d.longitude = v.point.longitude;
  }
  if (v.notes !== (base.notes ?? "")) d.notes = v.notes === "" ? null : v.notes;
  if (v.removePhoto && !v.photo && base.hasPhoto) d.removePhoto = true;
  if (acknowledgedNearbyIds) d.acknowledgedNearbyIds = acknowledgedNearbyIds;
  return d;
}

/**
 * B-44: what this user changed and still has to be saved on `stored`. `sent` holds the values the form
 * started from and those of every attempt, because the answer to any of them can be lost. A field that
 * is the same in all of them was never changed here: another user's edit of it stays (DEC-80).
 */
export function ownChanges(
  stored: AssetDetail,
  sent: FormValues[],
  v: FormValues,
  acknowledgedNearbyIds?: string[],
) {
  const notes = (x: FormValues) => (x.notes.trim() ? x.notes : "");
  const touched = (field: (x: FormValues) => unknown) => sent.some((x) => field(x) !== field(v));
  const data = patchData(stored, { ...v, notes: notes(v) }, stored.version, acknowledgedNearbyIds);
  if (!touched((x) => x.name.trim())) delete data.name;
  if (!touched((x) => x.categoryId)) delete data.categoryId;
  if (!touched((x) => x.status)) delete data.status;
  if (!touched(notes)) delete data.notes;
  if (!touched((x) => `${x.point?.latitude}|${x.point?.longitude}`)) {
    delete data.latitude;
    delete data.longitude;
  }
  const photo = touched((x) => x.photo) ? v.photo : null;
  const isEmpty =
    !photo && Object.keys(data).every((k) => k === "version" || k === "acknowledgedNearbyIds");
  return { data, photo, isEmpty };
}

/** The nearby check runs again only when location or category changed (AC-05.6, AC-05.7, R-03). */
export const nearbyKey = (v: FormValues) =>
  `${v.categoryId}|${v.point?.latitude ?? ""}|${v.point?.longitude ?? ""}`;

/** API field names (errors[].field) → form fields. */
export function fieldOf(apiField: string): FieldKey | undefined {
  if (apiField === "latitude" || apiField === "longitude") return "point";
  const known: FieldKey[] = ["name", "categoryId", "status", "notes", "photo"];
  return known.find((k) => apiField === k || apiField.startsWith(`${k}.`));
}

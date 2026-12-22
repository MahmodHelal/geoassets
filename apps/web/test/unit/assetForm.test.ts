import { expect, test } from "vitest";
import type { AssetDetail } from "../../src/features/assets/AssetDetails.tsx";
import {
  createData,
  emptyValues,
  fieldOf,
  nearbyKey,
  ownChanges,
  patchData,
  roundPoint,
  validate,
  valuesFrom,
} from "../../src/features/assets/assetForm.ts";

/** T-19 — FD F-04, F-06; PS §5.2, §5.3; BA §14 limits. */
const base: AssetDetail = {
  id: "a1",
  number: 7,
  name: "حديقة الملز",
  categoryId: "c1",
  status: "good",
  latitude: 24.664,
  longitude: 46.736,
  notes: null,
  hasPhoto: true,
  registeredAt: "2026-12-20T10:00:00Z",
  version: 3,
};

test("AC-04.2 required fields and the point", () => {
  expect(validate(emptyValues())).toEqual({
    point: "form.pointRequired",
    name: "common.required",
    categoryId: "common.required",
    status: "common.required",
  });
  expect(validate({ ...emptyValues(), name: "   " }).name).toBe("common.required");
});

test("AC-04.3 limits in code points: name 100/101 (trimmed), notes 1,000/1,001", () => {
  const ok = { ...valuesFrom(base), name: ` ${"س".repeat(100)} `, notes: "م".repeat(1000) };
  expect(validate(ok)).toEqual({});
  expect(validate({ ...ok, name: "س".repeat(101) }).name).toBe("form.maxName");
  expect(validate({ ...ok, notes: "م".repeat(1001) }).notes).toBe("form.maxNotes");
  expect(validate({ ...ok, name: "😀".repeat(100) })).toEqual({}); // 200 UTF-16 units
});

test("AC-04.6 photo: 5,242,880 bytes accepted, one more refused; a text file refused", () => {
  const file = (size: number, type: string) => ({ size, type }) as File;
  const v = valuesFrom(base);
  expect(validate({ ...v, photo: file(5_242_880, "image/jpeg") })).toEqual({});
  expect(validate({ ...v, photo: file(5_242_881, "image/png") }).photo).toBe(
    "errors.photo_too_large",
  );
  expect(validate({ ...v, photo: file(10, "text/plain") }).photo).toBe("errors.photo_type");
});

test("create data: trimmed name, empty notes left out, acknowledged ids passed", () => {
  const v = { ...valuesFrom(base), name: " اسم ", notes: "" };
  expect(createData(v)).toEqual({
    name: "اسم",
    categoryId: "c1",
    status: "good",
    latitude: 24.664,
    longitude: 46.736,
  });
  expect(createData(v, ["n1"]).acknowledgedNearbyIds).toEqual(["n1"]);
});

test("PS §5.3 patch: only changed fields, location sent together, notes cleared as null", () => {
  expect(patchData(base, valuesFrom(base), 3)).toEqual({ version: 3 });
  const moved = { ...valuesFrom(base), point: { latitude: 24.665, longitude: 46.736 } };
  expect(patchData(base, moved, 3)).toEqual({ version: 3, latitude: 24.665, longitude: 46.736 });
  const withNotes = { ...base, notes: "قديمة" };
  expect(patchData(withNotes, { ...valuesFrom(withNotes), notes: "" }, 4)).toEqual({
    version: 4,
    notes: null,
  });
  expect(patchData(base, { ...valuesFrom(base), removePhoto: true }, 3)).toEqual({
    version: 3,
    removePhoto: true,
  });
});

test("DEC-80 retry after a conflict uses the current version and keeps untouched fields out", () => {
  const mine = { ...valuesFrom(base), notes: "ملاحظتي" };
  expect(patchData(base, mine, 5)).toEqual({ version: 5, notes: "ملاحظتي" });
});

test("nearby key changes with category or location only (R-03)", () => {
  const v = valuesFrom(base);
  expect(nearbyKey({ ...v, name: "x", status: "out_of_service" })).toBe(nearbyKey(v));
  expect(nearbyKey({ ...v, categoryId: "c2" })).not.toBe(nearbyKey(v));
  expect(nearbyKey({ ...v, point: roundPoint(24.6641, 46.736) })).not.toBe(nearbyKey(v));
});

test("API error fields map to form fields", () => {
  expect(fieldOf("latitude")).toBe("point");
  expect(fieldOf("name")).toBe("name");
  expect(fieldOf("acknowledgedNearbyIds.0")).toBeUndefined();
  expect(roundPoint(24.1234567, 46.7654321)).toEqual({ latitude: 24.123457, longitude: 46.765432 });
});

test("B-44 a retry sends only what this user changed, whatever attempts were lost", () => {
  const first = valuesFrom(base);
  const point = { latitude: base.latitude, longitude: base.longitude };
  const a = { ...first, point };
  const b = { ...a, name: "Second name" };
  const stored = { ...base, name: "Second name", notes: "by another user", version: 4 };
  // Back to the first name after an edit whose answer was lost.
  expect(ownChanges(stored, [a, b], a).data).toEqual({ version: 4, name: base.name });
  // Never changed here: the other user's name and notes stay.
  expect(ownChanges(stored, [a, a], a)).toMatchObject({ isEmpty: true, data: { version: 4 } });
});

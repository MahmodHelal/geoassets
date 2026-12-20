import { expect, test } from "vitest";
import * as shared from "../src/index.js";

const asset = {
  name: "مدرسة",
  categoryId: "52f66d9e-d524-43da-a531-e27e10f3526c",
  status: "good",
  latitude: 24.7135517,
  longitude: 46.6752957,
};

test("BRL-07 Arabic, English and mixed asset names accept 100 code points and refuse 101", () => {
  for (const name of ["م".repeat(100), "a".repeat(100), "مa".repeat(49) + "ب🌳"]) {
    expect(shared.assetCreateDataSchema.parse({ ...asset, name: " " + name + " " }).name).toBe(
      name,
    );
    expect(shared.assetCreateDataSchema.safeParse({ ...asset, name: name + "a" }).success).toBe(
      false,
    );
    expect(shared.assetUpdateDataSchema.safeParse({ version: 1, name: name + "a" }).success).toBe(
      false,
    );
  }
});

test("BRL-07 notes preserve 1000 code points and refuse 1001", () => {
  const notes = " " + "🌳".repeat(998) + " ";
  expect(shared.assetCreateDataSchema.parse({ ...asset, notes }).notes).toBe(notes);
  expect(shared.assetUpdateDataSchema.parse({ version: 2, notes }).notes).toBe(notes);
  expect(shared.assetCreateDataSchema.safeParse({ ...asset, notes: notes + "a" }).success).toBe(
    false,
  );
  expect(shared.assetUpdateDataSchema.safeParse({ version: 2, notes: notes + "a" }).success).toBe(
    false,
  );
});

test("AC-04.2 asset creation requires name, category, status and both coordinates", () => {
  expect(shared.assetCreateDataSchema.parse(asset)).toEqual(asset);
  for (const field of Object.keys(asset)) {
    const result = shared.assetCreateDataSchema.safeParse({ ...asset, [field]: undefined });
    expect(result.error?.issues[0].path).toEqual([field]);
  }
  for (const invalid of [{ name: "  " }, { categoryId: "bad" }, { status: "bad" }]) {
    expect(shared.assetCreateDataSchema.safeParse({ ...asset, ...invalid }).success).toBe(false);
  }
});

test("ADR-005 coordinates are numeric, in range and have at most seven decimal places", () => {
  for (const point of [
    { latitude: -90, longitude: -180 },
    { latitude: 90, longitude: 180 },
    { latitude: 1e-7, longitude: 0 },
  ]) {
    expect(shared.assetCreateDataSchema.parse({ ...asset, ...point })).toMatchObject(point);
  }
  for (const invalid of [
    { latitude: -90.1 },
    { latitude: 91 },
    { longitude: -181 },
    { longitude: 181 },
    { latitude: "24" },
    { longitude: 46.12345678 },
    { latitude: 1e-8 },
  ]) {
    const input = { ...asset, ...invalid };
    expect(shared.assetCreateDataSchema.safeParse(input).success).toBe(false);
    expect(shared.assetUpdateDataSchema.safeParse({ ...input, version: 1 }).success).toBe(false);
  }
});

test("AC-04.8 number and registration date cannot be supplied or changed", () => {
  for (const extra of [{ number: 42 }, { registeredAt: "2026-12-15T07:30:00Z" }]) {
    expect(shared.assetCreateDataSchema.safeParse({ ...asset, ...extra }).success).toBe(false);
    expect(shared.assetUpdateDataSchema.safeParse({ version: 1, ...extra }).success).toBe(false);
  }
});

test("AC-05.5 nearby acknowledgements use asset UUIDs on create and edit", () => {
  const acknowledgedNearbyIds = ["49825cd6-0108-4271-a90a-9f912d2aeaa6"];
  const data = { ...asset, acknowledgedNearbyIds };
  expect(shared.assetCreateDataSchema.parse(data)).toEqual(data);
  expect(shared.assetUpdateDataSchema.parse({ ...data, version: 1 })).toEqual({
    ...data,
    version: 1,
  });
  expect(
    shared.assetCreateDataSchema.safeParse({ ...asset, acknowledgedNearbyIds: [1] }).success,
  ).toBe(false);
  expect(
    shared.assetUpdateDataSchema.safeParse({ version: 1, acknowledgedNearbyIds: ["bad"] }).success,
  ).toBe(false);
});

test("BRL-21 partial asset edits require version and refuse null required fields", () => {
  expect(shared.assetUpdateDataSchema.safeParse({ name: "Park" }).success).toBe(false);
  for (const field of Object.keys(asset)) {
    expect(shared.assetUpdateDataSchema.safeParse({ version: 1, [field]: null }).success).toBe(
      false,
    );
  }
  expect(shared.assetUpdateDataSchema.parse({ version: 2, name: " Park " })).toEqual({
    version: 2,
    name: "Park",
  });
});

test("PS §5.3 edits allow clearing notes and removing a photo without changing other fields", () => {
  for (const notes of [null, ""]) {
    const patch = { version: 1, notes, removePhoto: true };
    expect(shared.assetUpdateDataSchema.parse(patch)).toEqual(patch);
  }
  expect(shared.assetCreateDataSchema.safeParse({ ...asset, removePhoto: true }).success).toBe(
    false,
  );
});

test("PS §5.3 one coordinate alone reports location_incomplete", () => {
  for (const point of [{ latitude: 0 }, { longitude: 0 }]) {
    const result = shared.assetUpdateDataSchema.safeParse({ version: 1, ...point });
    expect(result.error?.issues[0].message).toBe("location_incomplete");
  }
  const patch = { version: 1, latitude: 0, longitude: 0 };
  expect(shared.assetUpdateDataSchema.parse(patch)).toEqual(patch);
});

test("AC-10.2 asset filters are optional and validate status and category UUID", () => {
  const filters = { q: "مدرسة 105", categoryId: asset.categoryId, status: "needs_maintenance" };
  expect(shared.assetQuerySchema.parse({})).toEqual({});
  expect(shared.assetQuerySchema.parse(filters)).toEqual(filters);
  for (const invalid of [{ status: "lost" }, { categoryId: "bad" }, { q: 105 }]) {
    expect(shared.assetQuerySchema.safeParse(invalid).success).toBe(false);
  }
});

test("BRL-24 Riyadh dates allow either bound, equal days and increasing ranges", () => {
  const from = "2024-02-29";
  const to = "2024-03-01";
  for (const range of [{ from }, { to }, { from, to: from }, { from, to }]) {
    expect(shared.assetQuerySchema.parse(range)).toEqual(range);
  }
});

test("AC-10.7 reversed dates report invalid_date_range and malformed days fail", () => {
  const result = shared.assetQuerySchema.safeParse({ from: "2026-01-01", to: "2025-12-31" });
  expect(result.error?.issues[0].message).toBe("invalid_date_range");
  for (const date of ["2025-02-29", "2024-13-01", "01/03/2024", "2024-01-01T00:00:00Z"]) {
    expect(shared.assetQuerySchema.safeParse({ from: date }).success).toBe(false);
    expect(shared.assetQuerySchema.safeParse({ to: date }).success).toBe(false);
  }
});

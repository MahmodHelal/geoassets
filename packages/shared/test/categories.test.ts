import { expect, test } from "vitest";
import * as shared from "../src/index.js";

const names = { nameAr: "حديقة", nameEn: "Park" };

test("BRL-15 both category names accept 100 code points and refuse 101 after trimming", () => {
  for (const [field, letter] of [
    ["nameAr", "ح"],
    ["nameEn", "P"],
  ] as const) {
    const value = letter.repeat(99) + "🌳";
    const valid = { ...names, [field]: " " + value + " " };
    const invalid = { ...names, [field]: value + letter };
    expect(shared.categoryCreateSchema.parse(valid)[field]).toBe(value);
    expect(shared.categoryUpdateSchema.parse({ ...valid, version: 1 })[field]).toBe(value);
    expect(shared.categoryCreateSchema.safeParse(invalid).success).toBe(false);
    expect(shared.categoryUpdateSchema.safeParse({ ...invalid, version: 1 }).success).toBe(false);
  }
});

test("AC-03.2 both names are required on create and edit and edits require version", () => {
  for (const field of ["nameAr", "nameEn"]) {
    for (const value of [undefined, "   "]) {
      const input = { ...names, [field]: value };
      expect(shared.categoryCreateSchema.safeParse(input).success).toBe(false);
      expect(shared.categoryUpdateSchema.safeParse({ ...input, version: 1 }).success).toBe(false);
    }
  }
  expect(shared.categoryUpdateSchema.safeParse(names).success).toBe(false);
});

test("DEC-81 category uniqueness keeps حديقة and حديقه distinct and preserves Latin case", () => {
  for (const nameAr of ["حديقة", "حديقه"]) {
    const input = { nameAr: " " + nameAr, nameEn: "Park " };
    expect(shared.categoryCreateSchema.parse(input)).toEqual({ nameAr, nameEn: "Park" });
    expect(shared.categoryUpdateSchema.parse({ ...input, version: 1 })).toEqual({
      nameAr,
      nameEn: "Park",
      version: 1,
    });
  }
});

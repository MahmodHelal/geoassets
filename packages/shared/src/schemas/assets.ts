import { z } from "zod";
import { assetStatuses } from "../enums.js";
import { MAX_ASSET_NAME_LENGTH, MAX_NOTES_LENGTH } from "../limits.js";
import { textField, version } from "./fields.js";

// One spelling, because ids are compared as text (nearby acknowledgement, unchanged category).
const uuid = z.uuid().toLowerCase();
const categoryId = uuid;
// PostgreSQL has no year 0000 (B-54).
const day = z.iso.date().refine((value) => !value.startsWith("0000"), { error: "invalid_date" });
const status = z.enum(assetStatuses);
const notes = textField(0, MAX_NOTES_LENGTH);
const coordinate = (limit: number) =>
  z
    .number()
    .min(-limit)
    .max(limit)
    .refine((value) => Number(value.toFixed(7)) === value)
    .meta({ multipleOf: 1e-7 });

export const assetCreateDataSchema = z.strictObject({
  name: textField(1, MAX_ASSET_NAME_LENGTH, true),
  categoryId,
  status,
  latitude: coordinate(90),
  longitude: coordinate(180),
  notes: notes.optional(),
  acknowledgedNearbyIds: z.array(uuid).optional(),
});

export const assetUpdateDataSchema = assetCreateDataSchema
  .partial()
  .extend({
    notes: notes.nullish(),
    removePhoto: z.boolean().optional(),
    version,
  })
  .refine(({ latitude, longitude }) => (latitude === undefined) === (longitude === undefined), {
    error: "location_incomplete",
  });

export const assetQuerySchema = z
  .strictObject({
    q: z.string().optional(),
    categoryId: categoryId.optional(),
    status: status.optional(),
    from: day.optional(),
    to: day.optional(),
  })
  .refine(({ from, to }) => from === undefined || to === undefined || from <= to, {
    error: "invalid_date_range",
    path: ["to"],
  });

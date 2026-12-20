import { z } from "zod";
import { MAX_CATEGORY_NAME_LENGTH } from "../limits.js";
import { textField, version } from "./fields.js";

// BRL-15. Uniqueness uses the trimmed spelling in each language.
const categoryName = textField(1, MAX_CATEGORY_NAME_LENGTH, true);

export const categoryCreateSchema = z.strictObject({
  nameAr: categoryName,
  nameEn: categoryName,
});

export const categoryUpdateSchema = categoryCreateSchema.extend({ version });

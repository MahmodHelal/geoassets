import { z } from "zod";

// Zod's string length checks count UTF-16 units. Keep the code point bounds in OpenAPI too.
export function textField(minLength: number, maxLength: number, trim = false) {
  const schema = trim ? z.string().trim() : z.string();
  return schema
    .refine((value) => {
      const length = [...value].length;
      return length >= minLength && length <= maxLength;
    })
    .meta({ minLength, maxLength });
}

export const version = z.int();

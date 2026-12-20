export const errorCodes = [
  "invalid_credentials",
  "account_inactive",
  "too_many_attempts",
  "validation",
  "unauthenticated",
  "forbidden",
  "username_taken",
  "version_conflict",
  "self_change_forbidden",
  "last_admin",
  "name_ar_taken",
  "name_en_taken",
  "category_in_use",
  "invalid_date_range",
  "nearby_assets",
  "outside_boundary",
  "photo_too_large",
  "photo_type",
  "location_incomplete",
  "photo_conflict",
] as const;

export type ErrorCode = (typeof errorCodes)[number];

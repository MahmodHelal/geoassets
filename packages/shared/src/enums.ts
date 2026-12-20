export const roles = ["admin", "viewer"] as const;
export type Role = (typeof roles)[number];

export const assetStatuses = ["good", "needs_maintenance", "out_of_service"] as const;
export type AssetStatus = (typeof assetStatuses)[number];

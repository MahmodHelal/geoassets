import type { Generated } from "kysely";

// T-02, §4. pg returns bigint and unparsed PostGIS geography values as strings.
export type UserRole = "admin" | "viewer";
export type AssetStatus = "good" | "needs_maintenance" | "out_of_service";

export interface DB {
  users: {
    id: Generated<string>;
    username: string;
    full_name: string;
    role: UserRole;
    is_active: Generated<boolean>;
    password_hash: string;
    version: Generated<number>;
    created_at: Generated<Date>;
    updated_at: Generated<Date>;
  };
  sessions: {
    token_hash: Buffer;
    user_id: string;
    created_at: Generated<Date>;
    last_seen_at: Generated<Date>;
    expires_at: Date;
  };
  login_failures: {
    id: Generated<string>;
    username_ci: string;
    ip: string | null;
    failed_at: Generated<Date>;
  };
  categories: {
    id: Generated<string>;
    name_ar: string;
    name_en: string;
    version: Generated<number>;
    created_at: Generated<Date>;
    updated_at: Generated<Date>;
  };
  assets: {
    id: Generated<string>;
    number: Generated<string>;
    name: string;
    name_search: string;
    category_id: string;
    status: AssetStatus;
    location: string;
    notes: string | null;
    photo_key: string | null;
    photo_type: "image/jpeg" | "image/png" | null;
    registered_at: Generated<Date>;
    updated_at: Generated<Date>;
    version: Generated<number>;
    deleted_at: Date | null;
    create_request_id: string;
  };
  boundary: {
    id: Generated<number>;
    name: string;
    geog: string;
    source: string;
    loaded_at: Generated<Date>;
  };
}

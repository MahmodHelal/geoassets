import { sql, type Kysely } from "kysely";

// T-02 — TECH_SPEC_PROJECT_v1 §4, kept verbatim.
export async function up(db: Kysely<unknown>) {
  await sql`CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TYPE user_role    AS ENUM ('admin', 'viewer');
CREATE TYPE asset_status AS ENUM ('good', 'needs_maintenance', 'out_of_service');

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username      varchar(30)  NOT NULL CHECK (username ~ '^[A-Za-z0-9._-]{3,30}$'),
  full_name     varchar(100) NOT NULL CHECK (length(btrim(full_name)) > 0),
  role          user_role    NOT NULL,
  is_active     boolean      NOT NULL DEFAULT true,
  password_hash text         NOT NULL,
  version       integer      NOT NULL DEFAULT 1,
  created_at    timestamptz  NOT NULL DEFAULT now(),
  updated_at    timestamptz  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_username_ci ON users (lower(username));            -- BRL-23

CREATE TABLE sessions (
  token_hash    bytea PRIMARY KEY,                                            -- SHA-256 of the cookie token
  user_id       uuid NOT NULL REFERENCES users(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at  timestamptz NOT NULL DEFAULT now(),
  expires_at    timestamptz NOT NULL                                          -- absolute limit (ADR-008)
);
CREATE INDEX sessions_user ON sessions (user_id);

CREATE TABLE login_failures (                                                -- throttling (ADR-008)
  id bigserial PRIMARY KEY, username_ci varchar(30) NOT NULL, ip inet, failed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_failures_user_time ON login_failures (username_ci, failed_at);

CREATE TABLE categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar    varchar(100) NOT NULL UNIQUE CHECK (length(name_ar) > 0),         -- BRL-15 (trimmed by the API); 100 = DEC-87
  name_en    varchar(100) NOT NULL UNIQUE CHECK (length(name_en) > 0),
  version    integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE asset_number_seq START 1;                                    -- ADR-010, BRL-06
CREATE TABLE assets (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number            bigint NOT NULL UNIQUE DEFAULT nextval('asset_number_seq'),
  name              varchar(100) NOT NULL CHECK (length(btrim(name)) > 0),     -- BRL-07
  name_search       varchar(200) NOT NULL,                                     -- normalized copy (ADR-010)
  category_id       uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT, -- BRL-16
  status            asset_status NOT NULL,                                     -- BRL-10
  location          geography(Point, 4326) NOT NULL,                           -- ADR-005
  notes             varchar(1000),                                             -- BRL-07
  photo_key         varchar(64),                                               -- file name in the photos volume
  photo_type        varchar(10) CHECK (photo_type IN ('image/jpeg','image/png')),
  registered_at     timestamptz NOT NULL DEFAULT now(),                        -- BRL-09, never updated
  updated_at        timestamptz NOT NULL DEFAULT now(),
  version           integer NOT NULL DEFAULT 1,                                -- BRL-21
  deleted_at        timestamptz,                                               -- BRL-14 soft delete
  create_request_id uuid NOT NULL UNIQUE                                       -- BRL-20 idempotency key
);
CREATE INDEX assets_location_active ON assets USING gist (location) WHERE deleted_at IS NULL;
CREATE INDEX assets_filter_active   ON assets (category_id, status, registered_at) WHERE deleted_at IS NULL;

CREATE TABLE boundary (                                                      -- ADR-006
  id serial PRIMARY KEY, name varchar(50) NOT NULL UNIQUE, geog geography(MultiPolygon, 4326) NOT NULL,
  source text NOT NULL, loaded_at timestamptz NOT NULL DEFAULT now()
);
`.execute(db);
}

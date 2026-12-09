-- FixMate - PostgreSQL schema
--
-- The default FixMate server stores everything in server-data/db.json so the
-- project runs with nothing to install. This file is the equivalent relational
-- schema for a production deployment: create the database, run this file, then
-- set DB_DRIVER=postgres and DATABASE_URL in server.env.
--
--   createdb fixmate
--   psql fixmate -f server/schema.sql

BEGIN;

DROP TABLE IF EXISTS reports, favorites, notifications, messages, reviews,
  quotations, requests, parts, suppliers, technician_services, technicians, users CASCADE;

-- ---------------------------------------------------------------- accounts --

CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT,
  role          TEXT NOT NULL CHECK (role IN ('customer','technician','supplier','admin')),
  area          TEXT,
  password_hash TEXT NOT NULL,
  joined        DATE NOT NULL DEFAULT CURRENT_DATE,
  blocked       BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX users_role_idx ON users (role);

-- ------------------------------------------------------------- technicians --

CREATE TABLE technicians (
  id                  TEXT PRIMARY KEY,
  user_id             TEXT REFERENCES users(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  shop_name           TEXT NOT NULL,
  initials            TEXT,
  lat                 DOUBLE PRECISION,
  lng                 DOUBLE PRECISION,
  area                TEXT,
  city                TEXT,
  rating              NUMERIC(2,1) NOT NULL DEFAULT 0,
  review_count        INTEGER NOT NULL DEFAULT 0,
  completed_repairs   INTEGER NOT NULL DEFAULT 0,
  categories          TEXT[] NOT NULL DEFAULT '{}',
  service_charge_low  INTEGER,
  service_charge_high INTEGER,
  working_hours       TEXT,
  available           BOOLEAN NOT NULL DEFAULT TRUE,
  verified            BOOLEAN NOT NULL DEFAULT FALSE,
  phone               TEXT,
  whatsapp            TEXT,
  about               TEXT,
  years_experience    INTEGER
);

CREATE INDEX technicians_area_idx       ON technicians (area);
CREATE INDEX technicians_categories_idx ON technicians USING GIN (categories);

CREATE TABLE technician_services (
  id            TEXT PRIMARY KEY,
  technician_id TEXT NOT NULL REFERENCES technicians(id) ON DELETE CASCADE,
  category      TEXT NOT NULL,
  name          TEXT NOT NULL,
  price_low     INTEGER,
  price_high    INTEGER,
  time_estimate TEXT
);

-- --------------------------------------------------- suppliers and parts ----

CREATE TABLE suppliers (
  id           TEXT PRIMARY KEY,
  user_id      TEXT REFERENCES users(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,
  area         TEXT,
  city         TEXT,
  lat          DOUBLE PRECISION,
  lng          DOUBLE PRECISION,
  rating       NUMERIC(2,1) NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  phone        TEXT,
  verified     BOOLEAN NOT NULL DEFAULT FALSE,
  hours        TEXT
);

CREATE TABLE parts (
  id              TEXT PRIMARY KEY,
  supplier_id     TEXT REFERENCES suppliers(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  category        TEXT NOT NULL,
  quality         TEXT NOT NULL CHECK (quality IN ('original','oem_plus','copy','refurbished')),
  compatible_models TEXT[] NOT NULL DEFAULT '{}',
  note            TEXT,
  price           INTEGER NOT NULL,
  stock           INTEGER NOT NULL DEFAULT 0,
  in_stock        BOOLEAN NOT NULL DEFAULT TRUE,
  warranty_months INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX parts_category_idx ON parts (category);
CREATE INDEX parts_models_idx   ON parts USING GIN (compatible_models);

-- ------------------------------------------------- requests and quotations --

CREATE TABLE requests (
  id                    TEXT PRIMARY KEY,
  customer_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  customer_name         TEXT NOT NULL,
  brand_id              TEXT NOT NULL,
  model_id              TEXT NOT NULL,
  problem_id            TEXT NOT NULL,
  notes                 TEXT,
  photos                TEXT[] NOT NULL DEFAULT '{}',
  area                  TEXT,
  lat                   DOUBLE PRECISION,
  lng                   DOUBLE PRECISION,
  preferred_time        TEXT,
  budget_low            INTEGER,
  budget_high           INTEGER,
  estimate_low          INTEGER,
  estimate_high         INTEGER,
  status                TEXT NOT NULL DEFAULT 'open'
                        CHECK (status IN ('open','quoted','in_progress','completed','cancelled')),
  assigned_technician_id TEXT REFERENCES technicians(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX requests_customer_idx ON requests (customer_id);
CREATE INDEX requests_status_idx   ON requests (status);

CREATE TABLE quotations (
  id             TEXT PRIMARY KEY,
  request_id     TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  technician_id  TEXT NOT NULL REFERENCES technicians(id) ON DELETE CASCADE,
  price_low      INTEGER NOT NULL,
  price_high     INTEGER NOT NULL,
  time_estimate  TEXT,
  parts_needed   TEXT,
  available      TEXT,
  note           TEXT,
  status         TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','accepted','declined','withdrawn')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (request_id, technician_id)
);

-- ---------------------------------------------- reviews, chat and the rest --

CREATE TABLE reviews (
  id                 TEXT PRIMARY KEY,
  technician_id      TEXT NOT NULL REFERENCES technicians(id) ON DELETE CASCADE,
  author_id          TEXT REFERENCES users(id) ON DELETE SET NULL,
  author_name        TEXT NOT NULL,
  request_id         TEXT REFERENCES requests(id) ON DELETE SET NULL,
  rating             SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  repair_quality     SMALLINT CHECK (repair_quality BETWEEN 1 AND 5),
  service_quality    SMALLINT CHECK (service_quality BETWEEN 1 AND 5),
  price_satisfaction SMALLINT CHECK (price_satisfaction BETWEEN 1 AND 5),
  time_taken         SMALLINT CHECK (time_taken BETWEEN 1 AND 5),
  body               TEXT NOT NULL,
  review_date        DATE NOT NULL DEFAULT CURRENT_DATE,
  verified           BOOLEAN NOT NULL DEFAULT FALSE,
  hidden             BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX reviews_technician_idx ON reviews (technician_id) WHERE hidden = FALSE;

CREATE TABLE messages (
  id            TEXT PRIMARY KEY,
  thread_id     TEXT NOT NULL,
  request_id    TEXT REFERENCES requests(id) ON DELETE CASCADE,
  customer_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  technician_id TEXT NOT NULL REFERENCES technicians(id) ON DELETE CASCADE,
  sender_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_role   TEXT NOT NULL CHECK (sender_role IN ('customer','technician')),
  body          TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read          BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX messages_thread_idx ON messages (thread_id, created_at);

CREATE TABLE notifications (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT,
  link       TEXT,
  read       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX notifications_user_idx ON notifications (user_id, read);

CREATE TABLE favorites (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('technician','part')),
  target_id  TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, kind, target_id)
);

CREATE TABLE reports (
  id           TEXT PRIMARY KEY,
  subject      TEXT NOT NULL,
  subject_type TEXT NOT NULL,
  reported_by  TEXT NOT NULL,
  reason       TEXT NOT NULL,
  report_date  DATE NOT NULL DEFAULT CURRENT_DATE,
  resolved     BOOLEAN NOT NULL DEFAULT FALSE
);

-- Average rating of a technician, kept in sync by the application layer.
CREATE OR REPLACE VIEW technician_ratings AS
  SELECT technician_id,
         ROUND(AVG(rating)::numeric, 1) AS rating,
         COUNT(*)                        AS review_count
  FROM reviews
  WHERE hidden = FALSE
  GROUP BY technician_id;

COMMIT;

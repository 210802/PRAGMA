CREATE TABLE IF NOT EXISTS businesses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gstin       TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  city        TEXT,
  sector      TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scores (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id      UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  bvi              SMALLINT NOT NULL CHECK (bvi BETWEEN 0 AND 100),
  prev_bvi         SMALLINT,
  fdp              FLOAT NOT NULL,
  trajectory       TEXT NOT NULL DEFAULT 'STABLE',
  prev_trajectory  TEXT DEFAULT 'STABLE',
  sub_fd           FLOAT DEFAULT 0,
  sub_rm           FLOAT DEFAULT 0,
  sub_ce           FLOAT DEFAULT 0,
  sub_os           FLOAT DEFAULT 0,
  sub_mp           FLOAT DEFAULT 0,
  scored_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alerts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id   UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  type          TEXT NOT NULL,
  severity      TEXT NOT NULL DEFAULT 'warn',
  description   TEXT,
  action        TEXT,
  rupee_impact  TEXT,
  resolved_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id          UUID PRIMARY KEY,
  role        TEXT NOT NULL DEFAULT 'lender',
  name        TEXT,
  org_name    TEXT,
  api_key     TEXT UNIQUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scores_business_id ON scores(business_id);
CREATE INDEX IF NOT EXISTS idx_scores_scored_at   ON scores(scored_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_business_id ON alerts(business_id);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at  ON alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_resolved    ON alerts(resolved_at) WHERE resolved_at IS NULL;

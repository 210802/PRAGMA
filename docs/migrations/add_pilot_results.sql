-- PRAGMA Migration: pilot_results table
-- ============================================================
-- Run in Supabase Dashboard → SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS pilot_results (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL,          -- auth.users.id
  nbfc_id         TEXT,                   -- from nbfc_clients
  run_at          TIMESTAMPTZ DEFAULT now(),
  borrower_count  INT NOT NULL,
  input_snapshot  JSONB NOT NULL,         -- raw input as submitted
  results         JSONB NOT NULL,         -- full API response
  summary         JSONB NOT NULL,         -- summary block only
  demo_mode       BOOLEAN DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_pilot_user
  ON pilot_results(user_id);

CREATE INDEX IF NOT EXISTS idx_pilot_nbfc
  ON pilot_results(nbfc_id);

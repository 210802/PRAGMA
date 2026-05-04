-- PRAGMA Migration: backtest_results table
-- ============================================================
-- Run in Supabase Dashboard → SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS backtest_results (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL,
  nbfc_id         TEXT,
  run_at          TIMESTAMPTZ DEFAULT now(),
  loan_count      INT NOT NULL,
  has_outcomes    BOOLEAN DEFAULT false,  -- true if defaulted col present
  input_snapshot  JSONB NOT NULL,
  results         JSONB NOT NULL,
  summary         JSONB NOT NULL,
  demo_mode       BOOLEAN DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_backtest_user
  ON backtest_results(user_id);

CREATE INDEX IF NOT EXISTS idx_backtest_nbfc
  ON backtest_results(nbfc_id);

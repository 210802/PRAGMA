-- PRAGMA Migration: contact_requests table
-- ============================================================
-- Run in Supabase Dashboard → SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS contact_requests (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  organisation TEXT NOT NULL,
  email        TEXT NOT NULL,
  phone        TEXT NOT NULL,
  source       TEXT DEFAULT 'pilot',     -- 'pilot' | 'backtest'
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_email
  ON contact_requests(email);

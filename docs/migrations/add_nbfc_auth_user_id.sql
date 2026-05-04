-- Migration: add auth_user_id to nbfc_clients
-- Safe to re-run (IF NOT EXISTS prevents duplicate-column errors)

ALTER TABLE nbfc_clients
  ADD COLUMN IF NOT EXISTS auth_user_id UUID;

CREATE UNIQUE INDEX IF NOT EXISTS idx_nbfc_clients_auth_user_id
  ON nbfc_clients(auth_user_id);

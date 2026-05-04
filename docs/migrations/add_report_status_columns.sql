-- Run in Supabase SQL editor before deploying the new report generation flow.
-- All columns use IF NOT EXISTS so this is safe to re-run.

ALTER TABLE field_agent_reports
  ADD COLUMN IF NOT EXISTS status        TEXT DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS report_text   TEXT,
  ADD COLUMN IF NOT EXISTS completed_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS error_message TEXT;

CREATE INDEX IF NOT EXISTS idx_reports_status
  ON field_agent_reports(status);

CREATE INDEX IF NOT EXISTS idx_reports_agent
  ON field_agent_reports(created_at DESC);

-- Migration: add msme_alert_subscriptions table
-- Run in Supabase SQL Editor or via psql
-- Safe to run multiple times (uses IF NOT EXISTS / ON CONFLICT)

CREATE TABLE IF NOT EXISTS msme_alert_subscriptions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id   TEXT NOT NULL,
  phone_number  TEXT NOT NULL,
  alert_types   TEXT[] NOT NULL DEFAULT '{}',
  active        BOOLEAN DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now(),

  UNIQUE (business_id, phone_number)
);

CREATE INDEX IF NOT EXISTS idx_alert_subs_business
  ON msme_alert_subscriptions(business_id);

CREATE INDEX IF NOT EXISTS idx_alert_subs_active
  ON msme_alert_subscriptions(business_id) WHERE active = true;

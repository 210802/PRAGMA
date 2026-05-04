-- PRAGMA Auth Seed — Demo Accounts
-- ============================================================
-- HOW TO RUN:
--   1. Open your Supabase project dashboard
--   2. Go to Authentication → Users → "Invite user" (for each account)
--      OR use the SQL below via Settings → SQL Editor
--   3. After creating auth users, run the nbfc_clients INSERT below
--
-- NOTE: Supabase does not allow direct INSERT into auth.users via SQL
-- in hosted projects. Use one of these approaches:
--
--   Option A (recommended): Supabase Dashboard
--     Authentication → Users → Add user
--     Email: admin@pragma.in   Password: pragma2026
--     (repeat for all 4 accounts)
--
--   Option B: Service Role API call (if scripting setup)
--     POST {SUPABASE_URL}/auth/v1/admin/users
--     Headers: { apikey: {SERVICE_ROLE_KEY}, Authorization: Bearer {SERVICE_ROLE_KEY} }
--     Body: { "email": "admin@pragma.in", "password": "pragma2026",
--             "app_metadata": { "role": "owner" } }
--
-- Demo accounts:
--   admin@pragma.in   → role: owner        → /dashboard
--   lender@pragma.in  → role: nbfc_manager → /dashboard
--   agent@pragma.in   → role: field_agent  → /agent
--   msme@pragma.in    → role: msme_user    → /mobile
-- ============================================================

-- Step 1: Create a demo NBFC client row
-- (Run AFTER creating auth users — replace UUIDs with actual auth user IDs)

-- Replace these placeholder UUIDs with the real auth.users.id values
-- after you create the users in the Supabase dashboard.

INSERT INTO nbfc_clients (id, auth_user_id, name, role, email, phone)
VALUES
  (gen_random_uuid(), 'REPLACE_WITH_ADMIN_USER_ID',  'Vaibhav Tripathi', 'owner',        'admin@pragma.in',  '+911234567890'),
  (gen_random_uuid(), 'REPLACE_WITH_LENDER_USER_ID', 'Sunita Rao',       'nbfc_manager', 'lender@pragma.in', '+911234567891'),
  (gen_random_uuid(), 'REPLACE_WITH_AGENT_USER_ID',  'Vikram Singh',     'field_agent',  'agent@pragma.in',  '+911234567892'),
  (gen_random_uuid(), 'REPLACE_WITH_MSME_USER_ID',   'Rohan Patel',      'msme_user',    'msme@pragma.in',   '+911234567893')
ON CONFLICT (auth_user_id) DO NOTHING;

-- Step 2: Set app_metadata.role for each user (Service Role API required)
-- This allows the frontend to read the role from the JWT without a DB lookup.
--
-- Run for each user via Supabase Admin API:
-- PATCH /auth/v1/admin/users/{user_id}
-- Body: { "app_metadata": { "role": "owner" } }   -- adjust role per account

-- Step 3: Verify
SELECT id, email, role FROM nbfc_clients ORDER BY role;

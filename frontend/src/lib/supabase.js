import { createClient } from "@supabase/supabase-js";

// Session is stored in React state only — not persisted across reloads.
// This satisfies the security requirement that tokens do not survive page reloads.
const noStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  { auth: { storage: noStorage, persistSession: false } },
);

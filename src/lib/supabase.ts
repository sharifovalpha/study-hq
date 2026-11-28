// Connection to your Supabase project (cloud database + file storage + login).
//
// These two values are PUBLIC by design: they only identify the project.
// What keeps your data private are the Row Level Security rules in the
// database, which only let a logged-in user read and write their own rows.
// Never put the secret / service_role key in this app.

import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = "https://idkumvpchmygfcapccfu.supabase.co";
export const SUPABASE_KEY = "sb_publishable_9FarpRZ75BNRyk4ibQSi3g_wC_bTuRE";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true }
});

export const FILES_BUCKET = "materials";

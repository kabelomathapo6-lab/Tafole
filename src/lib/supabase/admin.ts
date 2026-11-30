import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";

/**
 * Full-access client (bypasses Row Level Security). Server only: the import above makes the build
 * fail if this file is ever pulled into browser code. Only call it after checking who is asking.
 */
export function createAdminClient() {
  const { url } = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey)
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set on the server.");
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

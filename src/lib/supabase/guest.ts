import type { SupabaseClient, User } from "@supabase/supabase-js";

// Sign-ins that are still in progress, per client. Without this, two callers at the same moment
// (React runs a page's startup code twice in development, and two tabs can open together) would
// each create their own anonymous guest. The database ties a table session to ONE guest, so the
// later order would then be rejected as "invalid session".
const inFlight = new WeakMap<SupabaseClient, Promise<User>>();

/**
 * Guests have no account. When a QR code is scanned we sign them in anonymously so the database
 * can tie orders to their table session. Re-uses the existing session when there is one, and
 * makes sure simultaneous callers share a single sign-in.
 */
export function ensureGuestSession(supabase: SupabaseClient): Promise<User> {
  const running = inFlight.get(supabase);
  if (running) return running;

  const attempt = (async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) return data.session.user;

    const { data: created, error } = await supabase.auth.signInAnonymously();
    if (error || !created.user) {
      throw new Error(error?.message ?? "Could not start a guest session");
    }
    return created.user;
  })().finally(() => inFlight.delete(supabase));

  inFlight.set(supabase, attempt);
  return attempt;
}

import type { SupabaseClient } from "@supabase/supabase-js";
import { validateInvite } from "./staff-invite";

export type Result = {
  status: number;
  body: { error?: string; user_id?: string };
};

const fail = (status: number, error: string): Result => ({
  status,
  body: { error },
});

type Caller = { userId: string; restaurantId: string };

/**
 * The signed-in person must be a manager. `supabase` is the client that carries THEIR session, so
 * Row Level Security decides what they can see. The admin client is only used after this check passes.
 */
async function requireManager(
  supabase: SupabaseClient,
): Promise<{ caller: Caller } | { failure: Result }> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { failure: fail(401, "Sign in again to continue.") };

  const { data: profile } = await supabase
    .from("staff_profiles")
    .select("restaurant_id,role")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!profile || profile.role !== "manager")
    return { failure: fail(403, "Only managers can do this.") };

  return {
    caller: { userId: data.user.id, restaurantId: profile.restaurant_id },
  };
}

export async function createStaffAccount(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  raw: unknown,
): Promise<Result> {
  const auth = await requireManager(supabase);
  if ("failure" in auth) return auth.failure;

  const parsed = validateInvite(raw);
  if (!parsed.ok)
    return fail(
      400,
      Object.values(parsed.errors)[0] ?? "Check the details and try again.",
    );
  const { email, full_name, role, password } = parsed.value;

  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error || !created.data.user) {
    const message = created.error?.message ?? "";
    if (
      created.error?.code === "email_exists" ||
      /already|registered|exists/i.test(message)
    ) {
      return fail(409, "An account with that email already exists.");
    }
    return fail(500, "Could not create the account. Try again.");
  }
  const userId = created.data.user.id;

  // The new person always joins the manager's own restaurant; the browser cannot choose another one.
  const profile = await admin.from("staff_profiles").insert({
    user_id: userId,
    restaurant_id: auth.caller.restaurantId,
    role,
    full_name,
    email,
  });
  if (profile.error) {
    await admin.auth.admin.deleteUser(userId); // do not leave a login with no restaurant
    return fail(500, "Could not add them to your restaurant. Try again.");
  }

  return { status: 201, body: { user_id: userId } };
}

export async function removeStaffAccount(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  targetUserId: string,
): Promise<Result> {
  const auth = await requireManager(supabase);
  if ("failure" in auth) return auth.failure;

  if (targetUserId === auth.caller.userId)
    return fail(400, "You cannot remove your own account.");

  // Looked up with the manager's session, so people from other restaurants are simply not found.
  const { data: target } = await supabase
    .from("staff_profiles")
    .select("user_id,role")
    .eq("user_id", targetUserId)
    .maybeSingle();
  if (!target) return fail(404, "That person was not found.");

  if (target.role === "manager") {
    const { data: managers } = await supabase
      .from("staff_profiles")
      .select("user_id")
      .eq("role", "manager");
    if ((managers ?? []).length <= 1)
      return fail(409, "A restaurant needs at least one manager.");
  }

  const removed = await admin.auth.admin.deleteUser(targetUserId);
  if (removed.error) return fail(500, "Could not remove them. Try again.");
  return { status: 200, body: {} };
}

/** Rejects requests that come from another website (extra protection on top of cookie settings). */
export function isSameOrigin(request: {
  headers: { get(name: string): string | null };
}): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser callers do not send it; they still need a valid session
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

import type { SupabaseClient } from "@supabase/supabase-js";
import type { InviteInput, StaffRoleName } from "./staff-invite";

export type StaffMember = {
  user_id: string;
  full_name: string;
  role: StaffRoleName;
  email: string | null;
};

/** Everyone in the manager's restaurant, and who is asking. Row Level Security limits the list. */
export async function loadStaff(supabase: SupabaseClient) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("You are signed out. Sign in again.");

  const { data, error } = await supabase
    .from("staff_profiles")
    .select("user_id,full_name,role,email")
    .order("full_name");
  if (error) throw new Error(`Could not load staff: ${error.message}`);
  return { currentUserId: auth.user.id, staff: (data ?? []) as StaffMember[] };
}

export async function changeRole(
  supabase: SupabaseClient,
  userId: string,
  role: StaffRoleName,
) {
  const { data, error } = await supabase
    .from("staff_profiles")
    .update({ role })
    .eq("user_id", userId)
    .select("user_id")
    .maybeSingle();
  // The database blocks demoting the last manager and explains why in its message.
  if (error)
    throw new Error(
      error.code === "23514"
        ? error.message
        : `Could not change the role: ${error.message}`,
    );
  if (!data)
    throw new Error(
      "Could not change the role. Reload the page and try again.",
    );
}

async function send(url: string, init: RequestInit): Promise<void> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new Error(
      "Could not reach the server. Check your connection and try again.",
    );
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(body.error ?? "Something went wrong. Try again.");
  }
}

/** Creates a login on the server (it needs the secret key, which the browser never has). */
export function inviteStaff(input: InviteInput) {
  return send("/api/staff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function removeStaff(userId: string) {
  return send(`/api/staff/${encodeURIComponent(userId)}`, { method: "DELETE" });
}

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnalyticsOrder, AnalyticsRequest } from "./analytics";

function rangeBounds(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00.000`);
  const end = new Date(`${endDate}T23:59:59.999`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start > end
  ) {
    throw new Error("Please select a valid date range.");
  }
  return { from: start.toISOString(), to: end.toISOString() };
}

async function requireSignedIn(supabase: SupabaseClient) {
  const { data: auth, error } = await supabase.auth.getUser();
  if (error || !auth.user)
    throw new Error("You are signed out. Sign in again.");
}

/**
 * Loads restaurant orders within a date range.
 * Supabase RLS restricts results to the signed-in user's restaurant.
 */
export async function loadAnalyticsOrders(
  supabase: SupabaseClient,
  startDate: string,
  endDate: string,
): Promise<AnalyticsOrder[]> {
  const { from, to } = rangeBounds(startDate, endDate);
  await requireSignedIn(supabase);

  const { data, error } = await supabase
    .from("orders")
    .select("id,status,created_at,confirmed_at,ready_at")
    .gte("created_at", from)
    .lte("created_at", to)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Could not load analytics: ${error.message}`);
  return (data ?? []) as AnalyticsOrder[];
}

/** Waiter calls and bill requests in a date range, with when they were answered. */
export async function loadAnalyticsRequests(
  supabase: SupabaseClient,
  startDate: string,
  endDate: string,
): Promise<AnalyticsRequest[]> {
  const { from, to } = rangeBounds(startDate, endDate);
  await requireSignedIn(supabase);

  const { data, error } = await supabase
    .from("service_requests")
    .select("id,type,created_at,acknowledged_at")
    .gte("created_at", from)
    .lte("created_at", to)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Could not load analytics: ${error.message}`);
  return (data ?? []) as AnalyticsRequest[];
}

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnalyticsOrder } from "./analytics";

/**
 * Loads restaurant orders within a date range.
 * Supabase RLS restricts results to the signed-in user's restaurant.
 */
export async function loadAnalyticsOrders(
  supabase: SupabaseClient,
  startDate: string,
  endDate: string,
): Promise<AnalyticsOrder[]> {
 const start = new Date(`${startDate}T00:00:00.000`);
 const end = new Date(`${endDate}T23:59:59.999`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start > end
  ) {
    throw new Error("Please select a valid date range.");
  }

  const { data: auth, error: authError } = await supabase.auth.getUser();

  if (authError || !auth.user) {
    throw new Error("You are signed out. Sign in again.");
  }

  const { data, error } = await supabase
    .from("orders")
    .select("id,status,created_at,confirmed_at")
    .gte("created_at", start.toISOString())
    .lte("created_at", end.toISOString())
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Could not load analytics: ${error.message}`);
  }

  return (data ?? []) as AnalyticsOrder[];
}
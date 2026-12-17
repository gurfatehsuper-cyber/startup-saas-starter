import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { getPaddleEnvironment } from "./paddle-env";
import { canUse, highestPlan, planFromSubscription, upgradeMessage, type Feature, type Plan } from "./plans";

type Row = Database["public"]["Tables"]["subscriptions"]["Row"];

const snapshot = (row: Row) => ({
  productId: row.product_id,
  status: row.status,
  currentPeriodEnd: row.current_period_end,
});

/** The caller's own subscriptions for this environment, newest first (row-level security applies). */
export async function loadSubscriptions(supabase: SupabaseClient<Database>, userId: string): Promise<Row[]> {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", userId)
    .eq("environment", getPaddleEnvironment())
    .order("created_at", { ascending: false })
    .order("id")
    .limit(20);
  if (error) {
    console.error("loadSubscriptions", error);
    throw new Error("Could not check your plan");
  }
  return data;
}

export async function getUserPlan(supabase: SupabaseClient<Database>, userId: string): Promise<Plan> {
  if (await hasOwnerAccess(supabase, userId)) return "premium";
  const rows = await loadSubscriptions(supabase, userId);
  return highestPlan(rows.map(snapshot), new Date());
}

/** Read with the caller's authenticated client; roles cannot be assigned by app users. */
export async function hasOwnerAccess(supabase: SupabaseClient<Database>, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "owner")
    .maybeSingle();
  if (error) throw new Error("Could not check your account access");
  return data?.role === "owner";
}

/** The subscription that currently grants the plan, if any. */
export function currentSubscription(rows: Row[]): Row | null {
  const now = new Date();
  const plan = highestPlan(rows.map(snapshot), now);
  if (plan === "free") return null;
  return rows.find((row) => planFromSubscription(snapshot(row), now) === plan) ?? null;
}

/** null when allowed, otherwise the message explaining which plan is needed. */
export async function featureBlock(
  supabase: SupabaseClient<Database>,
  userId: string,
  feature: Feature,
): Promise<string | null> {
  const plan = await getUserPlan(supabase, userId);
  return canUse(plan, feature) ? null : upgradeMessage(feature);
}

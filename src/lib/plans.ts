// Single source of truth for what each subscription plan allows.
// Server functions enforce these; pages only use them to explain a locked feature.

export const PLANS = ["free", "pro", "premium"] as const;
export type Plan = (typeof PLANS)[number];

export const FEATURES = ["aiReports", "comparison", "scenarios", "portfolio"] as const;
export type Feature = (typeof FEATURES)[number];

export const PLAN_LABEL: Record<Plan, string> = { free: "Free", pro: "Pro", premium: "Premium" };
export const PLAN_MONTHLY_PRICE: Record<Plan, number> = { free: 0, pro: 19, premium: 39 };

/** Saved properties allowed on the Free plan; paid plans are unlimited. */
export const FREE_SAVED_PROPERTY_LIMIT = 1;

const MINIMUM_PLAN: Record<Feature, Plan> = {
  aiReports: "pro",
  comparison: "pro",
  scenarios: "pro",
  portfolio: "premium",
};

const rank = (plan: Plan) => PLANS.indexOf(plan);

export function requiredPlan(feature: Feature): Plan {
  return MINIMUM_PLAN[feature];
}

export function canUse(plan: Plan, feature: Feature): boolean {
  return rank(plan) >= rank(MINIMUM_PLAN[feature]);
}

/** null means unlimited. */
export function savedPropertyLimit(plan: Plan): number | null {
  return plan === "free" ? FREE_SAVED_PROPERTY_LIMIT : null;
}

export function canSaveAnotherProperty(plan: Plan, savedCount: number): boolean {
  const limit = savedPropertyLimit(plan);
  return limit === null || savedCount < limit;
}

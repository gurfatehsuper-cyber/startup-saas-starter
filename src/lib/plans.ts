// Single source of truth for what each subscription plan allows.
// Server functions enforce these; pages only use them to explain a locked feature.

export const PLANS = ["free", "pro", "premium"] as const;
export type Plan = (typeof PLANS)[number];

export const FEATURES = [
  "aiReports",
  "comparison",
  "scenarios",
  "portfolio",
  "aiAssistant",
  "exports",
  "advancedModeling",
] as const;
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
  aiAssistant: "premium",
  exports: "premium",
  advancedModeling: "premium",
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

/** Shown when a Free account tries to save more than its limit. */
export const PROPERTY_LIMIT_MESSAGE =
  "The Free plan saves 1 property. Upgrade to Pro to save as many as you like.";

export function upgradeMessage(feature: Feature): string {
  return `This is part of the ${PLAN_LABEL[requiredPlan(feature)]} plan. Upgrade to use it.`;
}

/** Catalog ids of the paid plans; the same in test and live. */
export const PAID_PLANS = ["pro", "premium"] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];
export const PLAN_PRODUCT_ID: Record<PaidPlan, string> = {
  pro: "pro_plan",
  premium: "premium_plan",
};
export const PLAN_PRICE_ID: Record<PaidPlan, string> = {
  pro: "pro_monthly",
  premium: "premium_monthly",
};

export interface SubscriptionSnapshot {
  productId: string;
  status: string;
  /** ISO date the paid period ends; null when the provider gave none. */
  currentPeriodEnd: string | null;
}

/**
 * The plan a subscription grants right now. A failed renewal keeps access while
 * the payment is retried; a cancelled plan keeps access until the paid period ends.
 */
export function planFromSubscription(sub: SubscriptionSnapshot | null, now: Date): Plan {
  if (!sub) return "free";
  const plan = PAID_PLANS.find((p) => PLAN_PRODUCT_ID[p] === sub.productId);
  if (!plan) return "free";
  const end = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).getTime() : null;
  const inPeriod = end !== null && end > now.getTime();
  if (sub.status === "canceled") return inPeriod ? plan : "free";
  if (sub.status === "active" || sub.status === "trialing" || sub.status === "past_due") {
    return end === null || inPeriod ? plan : "free";
  }
  return "free";
}

/** The best plan across all of a user's subscriptions. */
export function highestPlan(subs: SubscriptionSnapshot[], now: Date): Plan {
  return subs.reduce<Plan>((best, sub) => {
    const plan = planFromSubscription(sub, now);
    return rank(plan) > rank(best) ? plan : best;
  }, "free");
}

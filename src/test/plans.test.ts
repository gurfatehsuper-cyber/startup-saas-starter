import { describe, expect, it } from "vitest";

import {
  FREE_SAVED_PROPERTY_LIMIT,
  PLAN_MONTHLY_PRICE,
  canSaveAnotherProperty,
  canUse,
  highestPlan,
  planFromSubscription,
  requiredPlan,
  savedPropertyLimit,
} from "@/lib/plans";

describe("plans", () => {
  it("charges $0, $19 and $39 a month", () => {
    expect(PLAN_MONTHLY_PRICE).toEqual({ free: 0, pro: 19, premium: 39 });
  });

  it("keeps AI reports, comparison and scenarios for Pro and above", () => {
    for (const feature of ["aiReports", "comparison", "scenarios"] as const) {
      expect(canUse("free", feature)).toBe(false);
      expect(canUse("pro", feature)).toBe(true);
      expect(canUse("premium", feature)).toBe(true);
      expect(requiredPlan(feature)).toBe("pro");
    }
  });

  it("keeps portfolio analytics and the three advanced tools for Premium only", () => {
    for (const feature of ["portfolio", "aiAssistant", "exports", "advancedModeling"] as const) {
      expect(canUse("free", feature)).toBe(false);
      expect(canUse("pro", feature)).toBe(false);
      expect(canUse("premium", feature)).toBe(true);
      expect(requiredPlan(feature)).toBe("premium");
    }
  });

  it("allows exactly one saved property on Free and unlimited properties on paid plans", () => {
    expect(FREE_SAVED_PROPERTY_LIMIT).toBe(1);
    expect(savedPropertyLimit("free")).toBe(FREE_SAVED_PROPERTY_LIMIT);
    expect(canSaveAnotherProperty("free", FREE_SAVED_PROPERTY_LIMIT - 1)).toBe(true);
    expect(canSaveAnotherProperty("free", FREE_SAVED_PROPERTY_LIMIT)).toBe(false);
    expect(savedPropertyLimit("pro")).toBeNull();
    expect(canSaveAnotherProperty("pro", 500)).toBe(true);
    expect(canSaveAnotherProperty("premium", 500)).toBe(true);
  });

  it("saves exactly 1 property on Free", () => {
    expect(FREE_SAVED_PROPERTY_LIMIT).toBe(1);
    expect(canSaveAnotherProperty("free", 0)).toBe(true);
    expect(canSaveAnotherProperty("free", 1)).toBe(false);
  });

  const now = new Date("2026-12-16T12:00:00Z");
  const later = "2027-01-16T12:00:00Z";
  const earlier = "2026-12-01T12:00:00Z";

  it("gives the paid plan while a subscription is active", () => {
    expect(
      planFromSubscription(
        { productId: "pro_plan", status: "active", currentPeriodEnd: later },
        now,
      ),
    ).toBe("pro");
    expect(
      planFromSubscription(
        { productId: "premium_plan", status: "active", currentPeriodEnd: later },
        now,
      ),
    ).toBe("premium");
    expect(
      planFromSubscription(
        { productId: "pro_plan", status: "trialing", currentPeriodEnd: null },
        now,
      ),
    ).toBe("pro");
  });

  it("keeps access while a failed payment is being retried", () => {
    expect(
      planFromSubscription(
        { productId: "pro_plan", status: "past_due", currentPeriodEnd: later },
        now,
      ),
    ).toBe("pro");
  });

  it("keeps a cancelled plan until the paid period ends, then drops to Free", () => {
    expect(
      planFromSubscription(
        { productId: "premium_plan", status: "canceled", currentPeriodEnd: later },
        now,
      ),
    ).toBe("premium");
    expect(
      planFromSubscription(
        { productId: "premium_plan", status: "canceled", currentPeriodEnd: earlier },
        now,
      ),
    ).toBe("free");
    expect(
      planFromSubscription(
        { productId: "premium_plan", status: "canceled", currentPeriodEnd: null },
        now,
      ),
    ).toBe("free");
  });

  it("is Free with no subscription, a paused one or an unknown product", () => {
    expect(planFromSubscription(null, now)).toBe("free");
    expect(
      planFromSubscription(
        { productId: "pro_plan", status: "paused", currentPeriodEnd: later },
        now,
      ),
    ).toBe("free");
    expect(
      planFromSubscription({ productId: "other", status: "active", currentPeriodEnd: later }, now),
    ).toBe("free");
  });

  it("uses the best plan when someone has several subscriptions", () => {
    const subs = [
      { productId: "pro_plan", status: "canceled", currentPeriodEnd: earlier },
      { productId: "premium_plan", status: "active", currentPeriodEnd: later },
      { productId: "pro_plan", status: "active", currentPeriodEnd: later },
    ];
    expect(highestPlan(subs, now)).toBe("premium");
    expect(highestPlan([], now)).toBe("free");
  });
});

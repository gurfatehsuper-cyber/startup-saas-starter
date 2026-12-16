import { describe, expect, it } from "vitest";

import {
  FREE_SAVED_PROPERTY_LIMIT,
  PLAN_MONTHLY_PRICE,
  canSaveAnotherProperty,
  canUse,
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

  it("keeps portfolio analytics for Premium only", () => {
    expect(canUse("free", "portfolio")).toBe(false);
    expect(canUse("pro", "portfolio")).toBe(false);
    expect(canUse("premium", "portfolio")).toBe(true);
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
});

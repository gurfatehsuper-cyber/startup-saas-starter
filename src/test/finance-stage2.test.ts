import { describe, expect, it } from "vitest";

import {
  applyScenario,
  bestIndex,
  calculateMetrics,
  NO_ADJUSTMENTS,
  portfolioTotals,
  type PropertyInputs,
} from "@/lib/finance";

const base: PropertyInputs = {
  purchasePrice: 300000,
  downPayment: 60000,
  interestRate: 6.5,
  loanTermYears: 30,
  monthlyRent: 2500,
  annualPropertyTax: 3600,
  annualInsurance: 1200,
  monthlyMaintenance: 150,
  managementFeePct: 8,
  vacancyRate: 5,
  monthlyHoa: 100,
  closingCosts: 9000,
};

describe("scenario analysis", () => {
  it("changes nothing when there are no adjustments", () => {
    expect(calculateMetrics(applyScenario(base, NO_ADJUSTMENTS))).toEqual(calculateMetrics(base));
  });
  it("raises or lowers rent by a percentage", () => {
    expect(applyScenario(base, { ...NO_ADJUSTMENTS, rentChangePct: 10 }).monthlyRent).toBeCloseTo(2750, 6);
    expect(applyScenario(base, { ...NO_ADJUSTMENTS, rentChangePct: -10 }).monthlyRent).toBeCloseTo(2250, 6);
  });
  it("keeps the down payment at the same share of a changed price", () => {
    const s = applyScenario(base, { ...NO_ADJUSTMENTS, priceChangePct: -10 });
    expect(s.purchasePrice).toBeCloseTo(270000, 6);
    expect(s.downPayment).toBeCloseTo(54000, 6);
  });
  it("moves interest rate and vacancy by percentage points", () => {
    const s = applyScenario(base, { ...NO_ADJUSTMENTS, interestRateDelta: 1, vacancyDelta: 3 });
    expect(s.interestRate).toBeCloseTo(7.5, 6);
    expect(s.vacancyRate).toBeCloseTo(8, 6);
  });
  it("never lets vacancy or the interest rate go below zero", () => {
    const s = applyScenario(base, { ...NO_ADJUSTMENTS, interestRateDelta: -20, vacancyDelta: -20 });
    expect(s.interestRate).toBe(0);
    expect(s.vacancyRate).toBe(0);
  });
  it("scales tax, insurance, maintenance and HOA together", () => {
    const s = applyScenario(base, { ...NO_ADJUSTMENTS, expenseChangePct: 10 });
    expect(s.annualPropertyTax).toBeCloseTo(3960, 6);
    expect(s.annualInsurance).toBeCloseTo(1320, 6);
    expect(s.monthlyMaintenance).toBeCloseTo(165, 6);
    expect(s.monthlyHoa).toBeCloseTo(110, 6);
  });
  it("lower rent means lower cash flow", () => {
    const worse = calculateMetrics(applyScenario(base, { ...NO_ADJUSTMENTS, rentChangePct: -10 }));
    expect(worse.monthlyCashFlow).toBeLessThan(calculateMetrics(base).monthlyCashFlow);
  });
});

describe("portfolio totals", () => {
  it("adds up value, debt, equity and cash flow", () => {
    const one = calculateMetrics(base);
    const t = portfolioTotals([base, base]);
    expect(t.count).toBe(2);
    expect(t.totalValue).toBe(600000);
    expect(t.totalDebt).toBe(480000);
    expect(t.totalEquity).toBe(120000);
    expect(t.totalCashInvested).toBe(138000);
    expect(t.monthlyRent).toBe(5000);
    expect(t.monthlyCashFlow).toBeCloseTo(one.monthlyCashFlow * 2, 6);
    expect(t.capRate).toBeCloseTo(one.capRate ?? 0, 10);
    expect(t.cashOnCash).toBeCloseTo(one.cashOnCash ?? 0, 10);
  });
  it("has no ratios for an empty portfolio", () => {
    const t = portfolioTotals([]);
    expect(t.totalValue).toBe(0);
    expect(t.capRate).toBeNull();
    expect(t.cashOnCash).toBeNull();
  });
});

describe("comparison winner", () => {
  it("picks the highest or lowest value", () => {
    expect(bestIndex([1, 3, 2], "high")).toBe(1);
    expect(bestIndex([1, null, 0.5], "low")).toBe(2);
  });
  it("picks nobody on a tie or with a single value", () => {
    expect(bestIndex([2, 2, 1], "high")).toBeNull();
    expect(bestIndex([5, null], "high")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";

import {
  applyScenario,
  bestIndex,
  calculateMetrics,
  NO_ADJUSTMENTS,
  portfolioTotals,
  projectYears,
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
    expect(applyScenario(base, { ...NO_ADJUSTMENTS, rentChangePct: 10 }).monthlyRent).toBeCloseTo(
      2750,
      6,
    );
    expect(applyScenario(base, { ...NO_ADJUSTMENTS, rentChangePct: -10 }).monthlyRent).toBeCloseTo(
      2250,
      6,
    );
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
  it("moves the down payment by percentage points of the price", () => {
    const more = applyScenario(base, { ...NO_ADJUSTMENTS, downPaymentDelta: 10 });
    expect(more.downPayment).toBeCloseTo(90000, 6);
    expect(calculateMetrics(more).loanAmount).toBeCloseTo(210000, 6);
    const none = applyScenario(base, { ...NO_ADJUSTMENTS, downPaymentDelta: -50 });
    expect(none.downPayment).toBe(0);
    const all = applyScenario(base, { ...NO_ADJUSTMENTS, downPaymentDelta: 500 });
    expect(all.downPayment).toBeCloseTo(300000, 6);
  });
  it("leaves the property it was given untouched", () => {
    const copy = { ...base };
    applyScenario(base, {
      rentChangePct: -10,
      priceChangePct: 5,
      interestRateDelta: 1,
      vacancyDelta: 5,
      expenseChangePct: 20,
      downPaymentDelta: 10,
    });
    expect(base).toEqual(copy);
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
  it("adds up a year of expenses: running costs plus mortgage payments", () => {
    const one = calculateMetrics(base);
    const t = portfolioTotals([base, base]);
    // Per property: tax 3,600 + insurance 1,200 + maintenance 1,800 + HOA 1,200 + management 2,280.
    expect(t.annualOperatingExpenses).toBeCloseTo(20160, 6);
    expect(t.annualDebtService).toBeCloseTo(one.monthlyMortgage * 24, 6);
    expect(t.annualExpenses).toBeCloseTo(20160 + one.monthlyMortgage * 24, 6);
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

describe("10-year projection", () => {
  it("covers ten years by default", () => {
    expect(projectYears(base).map((y) => y.year)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it("adds up cash flow with rent and costs held as entered", () => {
    const m = calculateMetrics(base);
    const p = projectYears(base);
    expect(p[0]?.annualCashFlow).toBeCloseTo(m.annualCashFlow, 4);
    expect(p[9]?.cumulativeCashFlow).toBeCloseTo(m.annualCashFlow * 10, 3);
  });
  it("pays the loan down and counts that as equity", () => {
    // $240,000 at 0% over 30 years repays $8,000 a year.
    const p = projectYears({ ...base, interestRate: 0 });
    expect(p[9]?.loanBalance).toBeCloseTo(160000, 4);
    expect(p[9]?.equity).toBeCloseTo(140000, 4);
  });
  it("stops the mortgage payment once the loan is paid off", () => {
    const short = { ...base, loanTermYears: 5 };
    const p = projectYears(short);
    expect(p[4]?.loanBalance).toBeCloseTo(0, 4);
    expect(p[5]?.annualCashFlow).toBeCloseTo(calculateMetrics(short).noi, 6);
    expect(p[5]?.equity).toBeCloseTo(300000, 4);
  });
  it("keeps year 1 as entered and compounds rent growth from year 2", () => {
    const p = projectYears(base, 10, {
      rentGrowthPct: 2,
      expenseGrowthPct: 0,
      propertyValueGrowthPct: 0,
    });
    expect(p[0]?.effectiveGrossIncome).toBeCloseTo(calculateMetrics(base).effectiveGrossIncome, 6);
    expect(p[1]?.effectiveGrossIncome).toBeCloseTo(
      calculateMetrics(base).effectiveGrossIncome * 1.02,
      6,
    );
    expect(p[2]?.effectiveGrossIncome).toBeCloseTo(
      calculateMetrics(base).effectiveGrossIncome * 1.02 * 1.02,
      6,
    );
  });
  it("grows fixed expenses while management stays linked to collected rent", () => {
    const p = projectYears(base, 10, {
      rentGrowthPct: 0,
      expenseGrowthPct: 10,
      propertyValueGrowthPct: 0,
    });
    // Year 2 fixed costs: 7,800 × 1.10; management remains 2,280 at flat rent.
    expect(p[1]?.operatingExpenses).toBeCloseTo(10860, 6);
  });
  it("compounds property value and subtracts the remaining loan to find equity", () => {
    const p = projectYears(base, 10, {
      rentGrowthPct: 0,
      expenseGrowthPct: 0,
      propertyValueGrowthPct: 3,
    });
    expect(p[0]?.propertyValue).toBeCloseTo(300000, 6);
    expect(p[1]?.propertyValue).toBeCloseTo(309000, 6);
    expect(p[1]?.equity).toBeCloseTo(309000 - p[1]!.loanBalance, 6);
  });
  it("does not let a decline below minus 100 percent create negative values", () => {
    const p = projectYears(base, 3, {
      rentGrowthPct: -150,
      expenseGrowthPct: -150,
      propertyValueGrowthPct: -150,
    });
    expect(p[1]?.effectiveGrossIncome).toBe(0);
    expect(p[1]?.operatingExpenses).toBe(0);
    expect(p[1]?.propertyValue).toBe(0);
  });
});

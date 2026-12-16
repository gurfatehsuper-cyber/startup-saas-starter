import { describe, expect, it } from "vitest";

import {
  amortizationSchedule,
  calculateMetrics,
  monthlyMortgagePayment,
  summarizePortfolio,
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
  monthlyHoa: 0,
  closingCosts: 9000,
};

describe("monthly mortgage payment", () => {
  it("matches the standard amortization formula", () => {
    expect(monthlyMortgagePayment(240000, 6.5, 30)).toBeCloseTo(1516.96, 2);
  });
  it("splits the loan evenly at 0% interest", () => {
    expect(monthlyMortgagePayment(120000, 0, 10)).toBeCloseTo(1000, 6);
  });
  it("is zero with no loan", () => {
    expect(monthlyMortgagePayment(0, 6.5, 30)).toBe(0);
  });
});

describe("amortization schedule", () => {
  it("pays the loan off by the end of the term", () => {
    const years = amortizationSchedule(240000, 6.5, 30);
    expect(years).toHaveLength(30);
    expect(years.at(-1)?.balance).toBeCloseTo(0, 2);
    const principal = years.reduce((s, y) => s + y.principalPaid, 0);
    expect(principal).toBeCloseTo(240000, 2);
  });
});

describe("property metrics", () => {
  const m = calculateMetrics(base);

  it("computes income after vacancy", () => {
    expect(m.grossAnnualRent).toBe(30000);
    expect(m.vacancyLoss).toBeCloseTo(1500, 6);
    expect(m.effectiveGrossIncome).toBeCloseTo(28500, 6);
  });
  it("computes operating expenses and NOI", () => {
    // 3600 tax + 1200 insurance + 1800 maintenance + 0 HOA + 8% of 28500 management
    expect(m.annualOperatingExpenses).toBeCloseTo(8880, 6);
    expect(m.noi).toBeCloseTo(19620, 6);
  });
  it("computes cap rate as NOI over purchase price", () => {
    expect(m.capRate).toBeCloseTo(0.0654, 4);
  });
  it("computes cash flow after debt service", () => {
    expect(m.annualDebtService).toBeCloseTo(18203.56, 1);
    expect(m.annualCashFlow).toBeCloseTo(1416.44, 1);
    expect(m.monthlyCashFlow).toBeCloseTo(118.04, 1);
  });
  it("computes cash-on-cash return over down payment plus closing costs", () => {
    expect(m.totalCashInvested).toBe(69000);
    expect(m.cashOnCash).toBeCloseTo(0.02053, 4);
  });
  it("adds first-year principal paydown to ROI", () => {
    expect(m.firstYearPrincipalPaid).toBeGreaterThan(0);
    expect(m.roi).toBeCloseTo((m.annualCashFlow + m.firstYearPrincipalPaid) / 69000, 10);
  });
  it("computes break-even occupancy", () => {
    // (6600 fixed + 18203.56 debt) / (30000 rent less 8% management)
    expect(m.breakEvenOccupancy).toBeCloseTo(0.8987, 3);
  });
  it("returns null ratios instead of dividing by zero", () => {
    const empty = calculateMetrics({ ...base, purchasePrice: 0, downPayment: 0, closingCosts: 0, monthlyRent: 0 });
    expect(empty.capRate).toBeNull();
    expect(empty.cashOnCash).toBeNull();
    expect(empty.roi).toBeNull();
    expect(empty.breakEvenOccupancy).toBeNull();
  });
  it("has no mortgage on an all-cash purchase", () => {
    const cash = calculateMetrics({ ...base, downPayment: 300000 });
    expect(cash.monthlyMortgage).toBe(0);
    expect(cash.annualCashFlow).toBeCloseTo(cash.noi, 6);
  });
});

describe("portfolio summary", () => {
  it("totals value, rent and cash flow and separates owned from evaluating", () => {
    const s = summarizePortfolio([
      { inputs: base, status: "owned" },
      { inputs: base, status: "evaluating" },
    ]);
    expect(s.count).toBe(2);
    expect(s.ownedCount).toBe(1);
    expect(s.evaluatingCount).toBe(1);
    expect(s.totalValue).toBe(600000);
    expect(s.monthlyRent).toBe(5000);
    expect(s.monthlyCashFlow).toBeCloseTo(236.07, 1);
    expect(s.averageCapRate).toBeCloseTo(0.0654, 4);
  });
});

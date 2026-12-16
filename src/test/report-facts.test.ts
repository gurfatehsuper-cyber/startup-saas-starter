import { describe, expect, it } from "vitest";

import { DEFAULT_INPUTS } from "@/lib/finance";
import { reportBlockers, reportFacts, unsupportedFigures, zeroEntries } from "@/lib/report-facts";

const allowed = "Monthly cash flow: -$475. Cap rate: 6.5%. Purchase price: $300,000. Vacancy rate: 5%";

describe("figures an AI report may quote", () => {
  it("accepts figures the app supplied, however the sign is worded", () => {
    expect(unsupportedFigures("It loses $475 a month on a $300,000 price at a 6.50% cap rate.", allowed)).toEqual([]);
    expect(unsupportedFigures("Vacancy of 5 percent is assumed.", allowed)).toEqual([]);
  });
  it("flags a dollar amount or percentage the app never supplied", () => {
    expect(unsupportedFigures("Rents nearby average $2,900 and grow 3% a year.", allowed)).toEqual(["$2,900", "3%"]);
  });
  it("flags rounded shorthand such as $300k", () => {
    expect(unsupportedFigures("A $300k purchase.", allowed)).toEqual(["$300k"]);
  });
  it("ignores numbers that are not money or percentages", () => {
    expect(unsupportedFigures("Over 10 years on a 30-year loan.", allowed)).toEqual([]);
  });
  it("supplies the calculator's own cash flow, cap rate, ROI and cash-on-cash", () => {
    const labels = reportFacts(DEFAULT_INPUTS).calculated.map((f) => f.label).join("|");
    for (const metric of ["Monthly cash flow", "Cap rate", "Cash-on-cash return", "First-year ROI"]) {
      expect(labels).toContain(metric);
    }
    expect(reportFacts(DEFAULT_INPUTS).projection).toHaveLength(10);
  });
});

describe("incomplete properties", () => {
  it("cannot be reported on without a purchase price and rent", () => {
    expect(reportBlockers(DEFAULT_INPUTS)).toEqual([]);
    expect(reportBlockers({ ...DEFAULT_INPUTS, purchasePrice: 0, monthlyRent: 0 })).toEqual(["purchase price", "monthly rent"]);
  });
  it("points out costs left at zero", () => {
    expect(zeroEntries(DEFAULT_INPUTS)).toEqual([]);
    expect(zeroEntries({ ...DEFAULT_INPUTS, annualInsurance: 0, vacancyRate: 0 })).toEqual(["Insurance", "Vacancy"]);
  });
});

// The figures an AI report is allowed to talk about, and the checks that keep
// the AI's wording tied to them. Every number here comes from finance.ts.

import { calculateMetrics, projectYears, type PropertyInputs } from "./finance";

const usd = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
const pctValue = (n: number) => `${Number(n.toFixed(2))}%`;
const ratio = (fraction: number | null) => (fraction === null ? "not available" : pctValue(fraction * 100));

export interface Fact {
  label: string;
  value: string;
}

/** Reasons a report cannot be written yet, in the user's words. Empty when it can. */
export function reportBlockers(inputs: PropertyInputs): string[] {
  const out: string[] = [];
  if (!(inputs.purchasePrice > 0)) out.push("purchase price");
  if (!(inputs.monthlyRent > 0)) out.push("monthly rent");
  return out;
}

/** Costs that are almost never really zero, so a zero most likely means "not entered yet". */
export function zeroEntries(inputs: PropertyInputs): string[] {
  const out: string[] = [];
  if (!(inputs.annualPropertyTax > 0)) out.push("Property tax");
  if (!(inputs.annualInsurance > 0)) out.push("Insurance");
  if (!(inputs.monthlyMaintenance > 0)) out.push("Maintenance");
  if (!(inputs.vacancyRate > 0)) out.push("Vacancy");
  return out;
}

export function reportFacts(inputs: PropertyInputs): { entered: Fact[]; calculated: Fact[]; projection: Fact[] } {
  const m = calculateMetrics(inputs);
  const years = projectYears(inputs);
  const downShare = inputs.purchasePrice > 0 ? inputs.downPayment / inputs.purchasePrice : null;
  return {
    entered: [
      { label: "Purchase price", value: usd(inputs.purchasePrice) },
      { label: "Down payment", value: `${usd(inputs.downPayment)} (${ratio(downShare)} of the price)` },
      { label: "Closing costs", value: usd(inputs.closingCosts) },
      { label: "Interest rate", value: pctValue(inputs.interestRate) },
      { label: "Loan term", value: `${inputs.loanTermYears} years` },
      { label: "Monthly rent", value: usd(inputs.monthlyRent) },
      { label: "Vacancy rate", value: pctValue(inputs.vacancyRate) },
      { label: "Property tax per year", value: usd(inputs.annualPropertyTax) },
      { label: "Insurance per year", value: usd(inputs.annualInsurance) },
      { label: "Maintenance per month", value: usd(inputs.monthlyMaintenance) },
      { label: "Management fee", value: `${pctValue(inputs.managementFeePct)} of collected rent` },
      { label: "HOA per month", value: usd(inputs.monthlyHoa) },
    ],
    calculated: [
      { label: "Loan amount", value: usd(m.loanAmount) },
      { label: "Monthly mortgage payment", value: usd(m.monthlyMortgage) },
      { label: "Mortgage payments per year", value: usd(m.annualDebtService) },
      { label: "Total cash invested (down payment plus closing costs)", value: usd(m.totalCashInvested) },
      { label: "Rent per year if never vacant", value: usd(m.grossAnnualRent) },
      { label: "Rent per year after vacancy", value: usd(m.effectiveGrossIncome) },
      { label: "Operating expenses per year (tax, insurance, maintenance, management, HOA)", value: usd(m.annualOperatingExpenses) },
      { label: "Net operating income per year", value: usd(m.noi) },
      { label: "Monthly cash flow", value: usd(m.monthlyCashFlow) },
      { label: "Annual cash flow", value: usd(m.annualCashFlow) },
      { label: "Cap rate", value: ratio(m.capRate) },
      { label: "Cash-on-cash return", value: ratio(m.cashOnCash) },
      { label: "First-year ROI (cash flow plus loan principal paid down, over cash invested)", value: ratio(m.roi) },
      { label: "Break-even occupancy", value: ratio(m.breakEvenOccupancy) },
    ],
    projection: years.map((y) => ({
      label: `Year ${y.year}`,
      value: `cash flow that year ${usd(y.annualCashFlow)}; cash flow so far ${usd(y.cumulativeCashFlow)}; loan balance ${usd(y.loanBalance)}; equity ${usd(y.equity)}`,
    })),
  };
}

const MONEY = /\$\s?(\d[\d,]*(?:\.\d+)?)(\s?(?:k|m|bn|thousand|million|billion)\b)?/gi;
const PERCENT = /(\d[\d,]*(?:\.\d+)?)\s?(?:%|percent\b)/gi;

function numbersIn(text: string, pattern: RegExp): { raw: string; value: number; scaled: boolean }[] {
  return [...text.matchAll(pattern)].map((match) => ({
    raw: match[0].trim(),
    value: Number((match[1] ?? "").replace(/,/g, "")),
    scaled: Boolean(match[2]),
  }));
}

/**
 * Dollar amounts and percentages in `text` that do not appear in `allowed`.
 * Signs are ignored, so "a loss of $475" matches "-$475".
 */
export function unsupportedFigures(text: string, allowed: string): string[] {
  const money = new Set(numbersIn(allowed, MONEY).map((n) => n.value));
  const percents = numbersIn(allowed, PERCENT).map((n) => n.value);
  const bad: string[] = [];
  for (const n of numbersIn(text, MONEY)) {
    if (n.scaled || !money.has(n.value)) bad.push(n.raw);
  }
  for (const n of numbersIn(text, PERCENT)) {
    if (!percents.some((p) => Math.abs(p - n.value) < 0.005)) bad.push(n.raw);
  }
  return [...new Set(bad)];
}

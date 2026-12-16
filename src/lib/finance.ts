// Pure financial calculations for a rental property. No AI, no I/O: every number
// the app shows comes from here, and src/test/finance.test.ts covers it.

export interface PropertyInputs {
  purchasePrice: number;
  downPayment: number;
  /** Annual interest rate in percent, e.g. 6.5 */
  interestRate: number;
  loanTermYears: number;
  monthlyRent: number;
  annualPropertyTax: number;
  annualInsurance: number;
  monthlyMaintenance: number;
  /** Management fee as a percent of collected rent */
  managementFeePct: number;
  /** Vacancy as a percent of the year */
  vacancyRate: number;
  monthlyHoa: number;
  closingCosts: number;
}

export interface ExpenseItem {
  key: "mortgage" | "tax" | "insurance" | "maintenance" | "management" | "hoa";
  label: string;
  monthly: number;
}

export interface PropertyMetrics {
  loanAmount: number;
  monthlyMortgage: number;
  grossAnnualRent: number;
  vacancyLoss: number;
  effectiveGrossIncome: number;
  annualOperatingExpenses: number;
  noi: number;
  annualDebtService: number;
  annualCashFlow: number;
  monthlyCashFlow: number;
  totalCashInvested: number;
  firstYearPrincipalPaid: number;
  /** Ratios are fractions (0.065 = 6.5%) or null when they cannot be computed. */
  capRate: number | null;
  cashOnCash: number | null;
  /** First-year return: cash flow plus loan principal paid down, over cash invested. */
  roi: number | null;
  breakEvenOccupancy: number | null;
  expenses: ExpenseItem[];
}

export const DEFAULT_INPUTS: PropertyInputs = {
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

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function monthlyMortgagePayment(
  loanAmount: number,
  annualRatePct: number,
  termYears: number,
): number {
  const principal = nonNeg(loanAmount);
  const months = Math.round(nonNeg(termYears) * 12);
  if (principal === 0 || months === 0) return 0;
  const r = nonNeg(annualRatePct) / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

export interface AmortizationYear {
  year: number;
  balance: number;
  principalPaid: number;
  interestPaid: number;
}

/** Year-by-year loan balance, with principal and interest paid in each year. */
export function amortizationSchedule(
  loanAmount: number,
  annualRatePct: number,
  termYears: number,
): AmortizationYear[] {
  const months = Math.round(nonNeg(termYears) * 12);
  const payment = monthlyMortgagePayment(loanAmount, annualRatePct, termYears);
  const r = nonNeg(annualRatePct) / 100 / 12;
  let balance = nonNeg(loanAmount);
  const years: AmortizationYear[] = [];
  let principalPaid = 0;
  let interestPaid = 0;
  for (let m = 1; m <= months; m++) {
    const interest = balance * r;
    const principal = Math.min(payment - interest, balance);
    balance -= principal;
    principalPaid += principal;
    interestPaid += interest;
    if (m % 12 === 0 || m === months) {
      years.push({
        year: Math.ceil(m / 12),
        balance: Math.max(balance, 0),
        principalPaid,
        interestPaid,
      });
      principalPaid = 0;
      interestPaid = 0;
    }
  }
  return years;
}

export function calculateMetrics(raw: PropertyInputs): PropertyMetrics {
  const price = nonNeg(raw.purchasePrice);
  const down = Math.min(nonNeg(raw.downPayment), price);
  const vacancy = Math.min(nonNeg(raw.vacancyRate), 100) / 100;
  const mgmt = Math.min(nonNeg(raw.managementFeePct), 100) / 100;

  const loanAmount = price - down;
  const monthlyMortgage = monthlyMortgagePayment(loanAmount, raw.interestRate, raw.loanTermYears);

  const grossAnnualRent = nonNeg(raw.monthlyRent) * 12;
  const vacancyLoss = grossAnnualRent * vacancy;
  const effectiveGrossIncome = grossAnnualRent - vacancyLoss;

  const tax = nonNeg(raw.annualPropertyTax);
  const insurance = nonNeg(raw.annualInsurance);
  const maintenance = nonNeg(raw.monthlyMaintenance) * 12;
  const hoa = nonNeg(raw.monthlyHoa) * 12;
  const management = effectiveGrossIncome * mgmt;
  const fixedExpenses = tax + insurance + maintenance + hoa;
  const annualOperatingExpenses = fixedExpenses + management;

  const noi = effectiveGrossIncome - annualOperatingExpenses;
  const annualDebtService = monthlyMortgage * 12;
  const annualCashFlow = noi - annualDebtService;
  const totalCashInvested = down + nonNeg(raw.closingCosts);

  const firstYear = amortizationSchedule(loanAmount, raw.interestRate, raw.loanTermYears)[0];
  const firstYearPrincipalPaid = firstYear?.principalPaid ?? 0;

  const collectable = grossAnnualRent * (1 - mgmt);

  return {
    loanAmount,
    monthlyMortgage,
    grossAnnualRent,
    vacancyLoss,
    effectiveGrossIncome,
    annualOperatingExpenses,
    noi,
    annualDebtService,
    annualCashFlow,
    monthlyCashFlow: annualCashFlow / 12,
    totalCashInvested,
    firstYearPrincipalPaid,
    capRate: price > 0 ? noi / price : null,
    cashOnCash: totalCashInvested > 0 ? annualCashFlow / totalCashInvested : null,
    roi:
      totalCashInvested > 0 ? (annualCashFlow + firstYearPrincipalPaid) / totalCashInvested : null,
    breakEvenOccupancy: collectable > 0 ? (fixedExpenses + annualDebtService) / collectable : null,
    expenses: [
      { key: "mortgage", label: "Mortgage", monthly: monthlyMortgage },
      { key: "tax", label: "Property tax", monthly: tax / 12 },
      { key: "insurance", label: "Insurance", monthly: insurance / 12 },
      { key: "maintenance", label: "Maintenance", monthly: maintenance / 12 },
      { key: "management", label: "Management", monthly: management / 12 },
      { key: "hoa", label: "HOA", monthly: hoa / 12 },
    ],
  };
}

export interface PortfolioSummary {
  count: number;
  ownedCount: number;
  evaluatingCount: number;
  totalValue: number;
  monthlyRent: number;
  monthlyCashFlow: number;
  /** NOI-weighted average: total NOI over total purchase price. */
  averageCapRate: number | null;
}

export function summarizePortfolio(
  items: { inputs: PropertyInputs; status: "evaluating" | "owned" }[],
): PortfolioSummary {
  let totalValue = 0;
  let monthlyRent = 0;
  let monthlyCashFlow = 0;
  let noi = 0;
  let ownedCount = 0;
  for (const item of items) {
    const m = calculateMetrics(item.inputs);
    totalValue += nonNeg(item.inputs.purchasePrice);
    monthlyRent += nonNeg(item.inputs.monthlyRent);
    monthlyCashFlow += m.monthlyCashFlow;
    noi += m.noi;
    if (item.status === "owned") ownedCount++;
  }
  return {
    count: items.length,
    ownedCount,
    evaluatingCount: items.length - ownedCount,
    totalValue,
    monthlyRent,
    monthlyCashFlow,
    averageCapRate: totalValue > 0 ? noi / totalValue : null,
  };
}

// ---- Scenario analysis -------------------------------------------------------

export interface ScenarioAdjustments {
  /** Percent change in monthly rent, e.g. -10 for 10% lower rent. */
  rentChangePct: number;
  /** Percent change in purchase price. The down payment keeps its share of the price. */
  priceChangePct: number;
  /** Change in the interest rate, in percentage points. */
  interestRateDelta: number;
  /** Change in the vacancy rate, in percentage points. */
  vacancyDelta: number;
  /** Percent change in property tax, insurance, maintenance and HOA. */
  expenseChangePct: number;
  /** Change in the down payment, in percentage points of the purchase price. */
  downPaymentDelta: number;
}

export const NO_ADJUSTMENTS: ScenarioAdjustments = {
  rentChangePct: 0,
  priceChangePct: 0,
  interestRateDelta: 0,
  vacancyDelta: 0,
  expenseChangePct: 0,
  downPaymentDelta: 0,
};

export const SCENARIO_PRESETS: { label: string; adjustments: ScenarioAdjustments }[] = [
  {
    label: "Optimistic",
    adjustments: {
      rentChangePct: 5,
      priceChangePct: 0,
      interestRateDelta: -0.5,
      vacancyDelta: -2,
      expenseChangePct: -5,
      downPaymentDelta: 0,
    },
  },
  {
    label: "Conservative",
    adjustments: {
      rentChangePct: -5,
      priceChangePct: 0,
      interestRateDelta: 0.5,
      vacancyDelta: 3,
      expenseChangePct: 10,
      downPaymentDelta: 0,
    },
  },
  {
    label: "Stress test",
    adjustments: {
      rentChangePct: -10,
      priceChangePct: 0,
      interestRateDelta: 1,
      vacancyDelta: 5,
      expenseChangePct: 20,
      downPaymentDelta: 0,
    },
  },
];

/** The same property with a "what if" applied. Pass the result to calculateMetrics. */
export function applyScenario(inputs: PropertyInputs, adj: ScenarioAdjustments): PropertyInputs {
  const scale = (value: number, pct: number) => nonNeg(value) * Math.max(0, 1 + pct / 100);
  const basePrice = nonNeg(inputs.purchasePrice);
  const baseShare = basePrice > 0 ? Math.min(nonNeg(inputs.downPayment), basePrice) / basePrice : 0;
  const downShare = Math.min(1, Math.max(0, baseShare + adj.downPaymentDelta / 100));
  const price = scale(inputs.purchasePrice, adj.priceChangePct);
  return {
    ...inputs,
    purchasePrice: price,
    downPayment: price * downShare,
    interestRate: Math.max(0, nonNeg(inputs.interestRate) + adj.interestRateDelta),
    monthlyRent: scale(inputs.monthlyRent, adj.rentChangePct),
    vacancyRate: Math.min(100, Math.max(0, nonNeg(inputs.vacancyRate) + adj.vacancyDelta)),
    annualPropertyTax: scale(inputs.annualPropertyTax, adj.expenseChangePct),
    annualInsurance: scale(inputs.annualInsurance, adj.expenseChangePct),
    monthlyMaintenance: scale(inputs.monthlyMaintenance, adj.expenseChangePct),
    monthlyHoa: scale(inputs.monthlyHoa, adj.expenseChangePct),
  };
}

// ---- Portfolio totals --------------------------------------------------------

export interface PortfolioTotals {
  count: number;
  /** Sum of purchase prices. */
  totalValue: number;
  /** Sum of the original loan amounts. */
  totalDebt: number;
  /** Purchase prices less original loans (the down payments). */
  totalEquity: number;
  totalCashInvested: number;
  monthlyRent: number;
  monthlyCashFlow: number;
  annualCashFlow: number;
  annualNoi: number;
  /** Tax, insurance, maintenance, management and HOA for a year. */
  annualOperatingExpenses: number;
  /** Mortgage payments for a year. */
  annualDebtService: number;
  /** Operating expenses plus mortgage payments for a year. */
  annualExpenses: number;
  /** Total NOI over total purchase price. */
  capRate: number | null;
  /** Total annual cash flow over total cash invested. */
  cashOnCash: number | null;
}

/** Totals for a group of properties. Callers decide which properties belong in the group. */
export function portfolioTotals(items: PropertyInputs[]): PortfolioTotals {
  const t = {
    totalValue: 0,
    totalDebt: 0,
    totalCashInvested: 0,
    monthlyRent: 0,
    annualCashFlow: 0,
    annualNoi: 0,
    annualOperatingExpenses: 0,
    annualDebtService: 0,
  };
  for (const inputs of items) {
    const m = calculateMetrics(inputs);
    t.totalValue += nonNeg(inputs.purchasePrice);
    t.totalDebt += m.loanAmount;
    t.totalCashInvested += m.totalCashInvested;
    t.monthlyRent += nonNeg(inputs.monthlyRent);
    t.annualCashFlow += m.annualCashFlow;
    t.annualNoi += m.noi;
    t.annualOperatingExpenses += m.annualOperatingExpenses;
    t.annualDebtService += m.annualDebtService;
  }
  return {
    count: items.length,
    ...t,
    totalEquity: t.totalValue - t.totalDebt,
    annualExpenses: t.annualOperatingExpenses + t.annualDebtService,
    monthlyCashFlow: t.annualCashFlow / 12,
    capRate: t.totalValue > 0 ? t.annualNoi / t.totalValue : null,
    cashOnCash: t.totalCashInvested > 0 ? t.annualCashFlow / t.totalCashInvested : null,
  };
}

// ---- Multi-year projection ---------------------------------------------------

export interface ProjectionYear {
  year: number;
  /** Rent after vacancy, with any annual rent growth applied. */
  effectiveGrossIncome: number;
  /** Tax, insurance, maintenance, management and HOA for the year. */
  operatingExpenses: number;
  noi: number;
  /** Mortgage payments made during the year; zero after the loan is paid off. */
  debtService: number;
  /** Cash flow in that year: NOI less that year's mortgage payments. */
  annualCashFlow: number;
  cumulativeCashFlow: number;
  /** Estimated value with the chosen annual appreciation applied. */
  propertyValue: number;
  /** Loan balance at the end of the year. */
  loanBalance: number;
  /** Property value less the loan balance at the end of the year. */
  equity: number;
}

export interface ProjectionAssumptions {
  /** Compound annual change in rent; year 1 uses the entered rent. */
  rentGrowthPct: number;
  /** Compound annual change in tax, insurance, maintenance and HOA. */
  expenseGrowthPct: number;
  /** Compound annual change in property value; year 1 uses the purchase price. */
  propertyValueGrowthPct: number;
}

export const FLAT_PROJECTION: ProjectionAssumptions = {
  rentGrowthPct: 0,
  expenseGrowthPct: 0,
  propertyValueGrowthPct: 0,
};

/**
 * Year-by-year outlook. Year 1 uses the entered numbers; growth compounds from
 * year 2. The original loan amortizes and its payment stops once it is paid off.
 * With FLAT_PROJECTION this is arithmetic on the entries, not a growth forecast.
 */
export function projectYears(
  raw: PropertyInputs,
  years = 10,
  assumptions: ProjectionAssumptions = FLAT_PROJECTION,
): ProjectionYear[] {
  const base = calculateMetrics(raw);
  const price = nonNeg(raw.purchasePrice);
  const schedule = amortizationSchedule(base.loanAmount, raw.interestRate, raw.loanTermYears);
  const out: ProjectionYear[] = [];
  let cumulative = 0;
  const factor = (rate: number, year: number) => {
    const safeRate = Number.isFinite(rate) ? Math.max(-100, rate) : 0;
    return Math.pow(1 + safeRate / 100, year - 1);
  };
  for (let year = 1; year <= years; year++) {
    const rentFactor = factor(assumptions.rentGrowthPct, year);
    const expenseFactor = factor(assumptions.expenseGrowthPct, year);
    const valueFactor = factor(assumptions.propertyValueGrowthPct, year);
    const yearly = calculateMetrics({
      ...raw,
      monthlyRent: nonNeg(raw.monthlyRent) * rentFactor,
      annualPropertyTax: nonNeg(raw.annualPropertyTax) * expenseFactor,
      annualInsurance: nonNeg(raw.annualInsurance) * expenseFactor,
      monthlyMaintenance: nonNeg(raw.monthlyMaintenance) * expenseFactor,
      monthlyHoa: nonNeg(raw.monthlyHoa) * expenseFactor,
    });
    const loanYear = schedule[year - 1];
    const debtService = loanYear ? loanYear.principalPaid + loanYear.interestPaid : 0;
    const loanBalance = loanYear ? loanYear.balance : 0;
    const propertyValue = price * valueFactor;
    const annualCashFlow = yearly.noi - debtService;
    cumulative += annualCashFlow;
    out.push({
      year,
      effectiveGrossIncome: yearly.effectiveGrossIncome,
      operatingExpenses: yearly.annualOperatingExpenses,
      noi: yearly.noi,
      debtService,
      annualCashFlow,
      cumulativeCashFlow: cumulative,
      propertyValue,
      loanBalance,
      equity: propertyValue - loanBalance,
    });
  }
  return out;
}

// ---- Comparison --------------------------------------------------------------

/**
 * Index of the single best value, or null when fewer than two values can be
 * compared or the best is a tie.
 */
export function bestIndex(values: (number | null)[], better: "high" | "low"): number | null {
  let best: number | null = null;
  let bestValue = 0;
  let comparable = 0;
  let tie = false;
  values.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) return;
    comparable++;
    if (best === null || (better === "high" ? v > bestValue : v < bestValue)) {
      best = i;
      bestValue = v;
      tie = false;
    } else if (v === bestValue) {
      tie = true;
    }
  });
  return comparable >= 2 && !tie ? best : null;
}

import { RotateCcw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  FLAT_PROJECTION,
  projectYears,
  type ProjectionAssumptions,
  type PropertyInputs,
} from "@/lib/finance";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

const controls: { key: keyof ProjectionAssumptions; label: string; min: number; max: number }[] = [
  { key: "rentGrowthPct", label: "Annual rent growth", min: -10, max: 15 },
  { key: "expenseGrowthPct", label: "Annual operating cost growth", min: -10, max: 15 },
  { key: "propertyValueGrowthPct", label: "Annual property value growth", min: -10, max: 15 },
];

export function AdvancedModel({ inputs }: { inputs: PropertyInputs }) {
  const [assumptions, setAssumptions] = useState<ProjectionAssumptions>(FLAT_PROJECTION);
  const years = projectYears(inputs, 10, assumptions);
  const tenth = years[9];
  if (!tenth) return null;

  return (
    <section
      aria-labelledby="advanced-model-heading"
      className="mt-8 rounded-xl border border-border bg-card p-5 shadow-card"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-emerald">
            Premium model
          </p>
          <h2 id="advanced-model-heading" className="mt-1 text-xl font-semibold">
            Advanced 10-year financial model
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Apply compound yearly growth to the scenario above. Year 1 uses the scenario exactly as
            shown; growth begins in year 2. These are assumptions you choose, not market
            predictions.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setAssumptions(FLAT_PROJECTION)}>
          <RotateCcw /> Reset growth
        </Button>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {controls.map((control) => (
          <div key={control.key}>
            <div className="flex items-baseline justify-between gap-3">
              <span id={`growth-${control.key}`} className="text-sm font-medium">
                {control.label}
              </span>
              <span className="tabular text-sm text-muted-foreground">
                {assumptions[control.key]}%
              </span>
            </div>
            <Slider
              className="mt-3"
              aria-labelledby={`growth-${control.key}`}
              min={control.min}
              max={control.max}
              step={0.5}
              value={[assumptions[control.key]]}
              onValueChange={(value) =>
                setAssumptions((current) => ({ ...current, [control.key]: value[0] ?? 0 }))
              }
            />
          </div>
        ))}
      </div>

      <dl className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Year-10 property value", money(tenth.propertyValue)],
          ["Year-10 equity", money(tenth.equity)],
          ["Year-10 cash flow", money(tenth.annualCashFlow)],
          ["10-year cumulative cash flow", money(tenth.cumulativeCashFlow)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-secondary p-4">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="tabular mt-1 text-lg font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 overflow-x-auto rounded-lg border border-border">
        <table
          className="w-full min-w-[960px] text-sm"
          aria-label="Advanced 10-year financial projection"
        >
          <thead className="bg-secondary">
            <tr className="text-left text-muted-foreground">
              {[
                "Year",
                "Rent after vacancy",
                "Operating costs",
                "Debt service",
                "Cash flow",
                "Cash flow so far",
                "Property value",
                "Loan balance",
                "Equity",
              ].map((label) => (
                <th key={label} scope="col" className="p-3 font-medium">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {years.map((year) => (
              <tr key={year.year} className="border-t border-border">
                <th scope="row" className="p-3 text-left font-medium">
                  {year.year}
                </th>
                <td className="tabular p-3">{money(year.effectiveGrossIncome)}</td>
                <td className="tabular p-3">{money(year.operatingExpenses)}</td>
                <td className="tabular p-3">{money(year.debtService)}</td>
                <td className={cn("tabular p-3", year.annualCashFlow < 0 && "text-negative")}>
                  {money(year.annualCashFlow)}
                </td>
                <td className={cn("tabular p-3", year.cumulativeCashFlow < 0 && "text-negative")}>
                  {money(year.cumulativeCashFlow)}
                </td>
                <td className="tabular p-3">{money(year.propertyValue)}</td>
                <td className="tabular p-3">{money(year.loanBalance)}</td>
                <td className="tabular p-3 font-medium">{money(year.equity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Management fees follow collected rent. Other operating costs use the cost-growth assumption.
        The original loan amortizes on its entered terms, and mortgage payments stop when it is paid
        off.
      </p>
    </section>
  );
}

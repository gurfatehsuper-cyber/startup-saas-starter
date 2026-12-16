import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { z } from "zod";

import { EmptyProperties } from "@/components/empty-properties";
import { PlanGate } from "@/components/plan-gate";
import { PageError, PageNotFound } from "@/components/page-states";
import { Checkbox } from "@/components/ui/checkbox";
import { bestIndex, calculateMetrics, type PropertyInputs, type PropertyMetrics } from "@/lib/finance";
import { compactMoney, money, percent } from "@/lib/format";
import { appHead } from "@/lib/head";
import { propertiesQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

const MAX_COMPARED = 4;

export const Route = createFileRoute("/_authenticated/compare")({
  validateSearch: z.object({ ids: z.string().array().default([]).catch([]) }),
  head: () => appHead("Compare Properties", "Compare your saved properties side by side."),
  loader: ({ context }) => context.queryClient.ensureQueryData(propertiesQuery),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: GatedCompare,
});

interface Row {
  label: string;
  value: (i: PropertyInputs, m: PropertyMetrics) => number | null;
  format: (v: number | null) => string;
  better?: "high" | "low";
}

const cash = (v: number | null) => (v === null ? "—" : money(v));

const rows: Row[] = [
  { label: "Purchase price", value: (i) => i.purchasePrice, format: cash, better: "low" },
  { label: "Cash needed to buy", value: (_, m) => m.totalCashInvested, format: cash, better: "low" },
  { label: "Monthly rent", value: (i) => i.monthlyRent, format: cash, better: "high" },
  { label: "Monthly mortgage", value: (_, m) => m.monthlyMortgage, format: cash },
  { label: "Monthly cash flow", value: (_, m) => m.monthlyCashFlow, format: cash, better: "high" },
  { label: "Net operating income / yr", value: (_, m) => m.noi, format: cash, better: "high" },
  { label: "Cap rate", value: (_, m) => m.capRate, format: percent, better: "high" },
  { label: "Cash-on-cash return", value: (_, m) => m.cashOnCash, format: percent, better: "high" },
  { label: "First-year ROI", value: (_, m) => m.roi, format: percent, better: "high" },
  { label: "Break-even occupancy", value: (_, m) => m.breakEvenOccupancy, format: percent, better: "low" },
];

function GatedCompare() {
  return (
    <PlanGate feature="comparison">
      <Compare />
    </PlanGate>
  );
}

function Compare() {
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const { ids } = Route.useSearch();
  const navigate = Route.useNavigate();
  const selected = properties.filter((p) => ids.includes(p.id)).slice(0, MAX_COMPARED);
  const metrics = selected.map((p) => calculateMetrics(p.inputs));

  function toggle(id: string, checked: boolean) {
    // Build from the URL's latest value so two quick clicks don't overwrite each other.
    void navigate({
      to: ".",
      search: (prev) => {
        const current = prev.ids.filter((x) => x !== id);
        return { ids: checked ? [...current, id].slice(0, MAX_COMPARED) : current };
      },
      replace: true,
    });
  }

  return (
    <div className="animate-rise">
      <h1 className="text-3xl font-semibold">Compare properties</h1>
      <p className="mt-1 text-sm text-muted-foreground">Pick two to four saved properties to see them side by side.</p>

      {properties.length === 0 ? (
        <EmptyProperties title="Nothing to compare yet" text="Save at least two properties from the analyzer to compare them." />
      ) : (
        <>
          <fieldset className="mt-8 rounded-xl border border-border bg-card p-5 shadow-card">
            <legend className="px-1 text-sm font-medium">
              Properties to compare ({selected.length} of {MAX_COMPARED})
            </legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {properties.map((p) => {
                const checked = selected.some((s) => s.id === p.id);
                return (
                  <label key={p.id} className="flex min-w-0 items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-sm has-[:checked]:border-emerald has-[[data-state=checked]]:border-emerald">
                    <Checkbox
                      checked={checked}
                      disabled={!checked && selected.length >= MAX_COMPARED}
                      onCheckedChange={(v) => toggle(p.id, v === true)}
                    />
                    <span className="min-w-0 truncate">{p.name}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {selected.length < 2 ? (
            <p className="mt-8 text-sm text-muted-foreground">
              {properties.length < 2
                ? "You need at least two saved properties to compare."
                : "Choose at least two properties above."}
            </p>
          ) : (
            <>
              <div className="mt-8 overflow-x-auto rounded-xl border border-border bg-card shadow-card">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th scope="col" className="p-4 font-medium text-muted-foreground">Metric</th>
                      {selected.map((p) => (
                        <th key={p.id} scope="col" className="p-4 font-semibold">
                          <span className="block max-w-[14rem] truncate">{p.name}</span>
                          <span className="block text-xs font-normal text-muted-foreground">
                            {p.status === "owned" ? "Owned" : "Being evaluated"}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const values = selected.map((p, i) => {
                        const m = metrics[i];
                        return m ? row.value(p.inputs, m) : null;
                      });
                      const best = row.better ? bestIndex(values, row.better) : null;
                      return (
                        <tr key={row.label} className="border-b border-border last:border-0">
                          <th scope="row" className="p-4 text-left font-normal text-muted-foreground">{row.label}</th>
                          {values.map((v, i) => (
                            <td key={selected[i]?.id ?? i} className={cn("tabular p-4 font-medium", best === i && "bg-emerald-soft")}>
                              {row.format(v)}
                              {best === i && (
                                <span className="ml-2 rounded-full bg-emerald px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-foreground">
                                  Best
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                "Best" marks the strongest value in each row. It compares the numbers only and is not a recommendation.
              </p>

              <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-card">
                <h2 className="text-lg font-semibold">Monthly cash flow</h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={selected.map((p, i) => ({ name: p.name, value: metrics[i]?.monthlyCashFlow ?? 0 }))}>
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis tickFormatter={(v) => compactMoney(Number(v))} tickLine={false} axisLine={false} fontSize={12} width={56} />
                      <Tooltip formatter={(v) => money(Number(v))} cursor={{ fill: "var(--secondary)" }} />
                      <Bar dataKey="value" name="Cash flow" radius={[6, 6, 0, 0]}>
                        {selected.map((p, i) => (
                          <Cell key={p.id} fill={(metrics[i]?.monthlyCashFlow ?? 0) >= 0 ? "var(--chart-2)" : "var(--negative)"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}

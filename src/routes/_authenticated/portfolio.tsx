import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { PlanGate } from "@/components/plan-gate";
import { PageError, PageNotFound } from "@/components/page-states";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { calculateMetrics, portfolioTotals } from "@/lib/finance";
import { compactMoney, money, percent } from "@/lib/format";
import { appHead } from "@/lib/head";
import { deleteProperty } from "@/lib/properties.functions";
import type { SavedProperty } from "@/lib/property-schema";
import { propertiesQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/portfolio")({
  head: () => appHead("Portfolio", "Totals and performance for the properties you own."),
  loader: ({ context }) => context.queryClient.ensureQueryData(propertiesQuery),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: GatedPortfolio,
});

const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"];

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "pos" | "neg" }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-card">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={cn("tabular mt-2 font-display text-2xl font-semibold", tone === "pos" && "text-emerald", tone === "neg" && "text-negative")}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function GatedPortfolio() {
  return (
    <PlanGate feature="portfolio">
      <Portfolio />
    </PlanGate>
  );
}

function Portfolio() {
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const owned = properties.filter((p) => p.status === "owned");
  const evaluating = properties.filter((p) => p.status === "evaluating");
  const totals = portfolioTotals(owned.map((p) => p.inputs));
  const chartData = owned.map((p) => ({
    name: p.name,
    value: p.inputs.purchasePrice,
    cashFlow: calculateMetrics(p.inputs).monthlyCashFlow,
  }));

  return (
    <div className="animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Portfolio</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Totals for the properties you own. Properties you're still evaluating are listed separately and never counted.
          </p>
        </div>
        <Button asChild className="bg-emerald text-emerald-foreground hover:bg-emerald/90">
          <Link to="/analyzer" search={{ status: "owned" }}><Plus /> Add a property you own</Link>
        </Button>
      </div>

      {owned.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <h2 className="text-xl font-semibold">No owned properties yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Add a property you already own with the button above. To move one you were evaluating, open its menu on
            the dashboard and choose "Mark as owned".
          </p>
          <Button asChild variant="outline" className="mt-6">
            <Link to="/dashboard">Go to dashboard</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Stat
              label="Total portfolio value"
              value={money(totals.totalValue)}
              hint={`${totals.count} owned ${totals.count === 1 ? "property" : "properties"}`}
            />
            <Stat label="Equity" value={money(totals.totalEquity)} hint={`Loans ${money(totals.totalDebt)} at purchase`} />
            <Stat
              label="Monthly cash flow"
              value={money(totals.monthlyCashFlow)}
              hint={`${money(totals.annualCashFlow)} per year`}
              tone={totals.monthlyCashFlow >= 0 ? "pos" : "neg"}
            />
            <Stat
              label="Total annual expenses"
              value={money(totals.annualExpenses)}
              hint={`Running costs ${money(totals.annualOperatingExpenses)} · mortgage ${money(totals.annualDebtService)}`}
            />
            <Stat label="Combined monthly rent" value={money(totals.monthlyRent)} hint="Before vacancy" />
            <Stat label="Cash-on-cash return" value={percent(totals.cashOnCash)} hint={`Portfolio cap rate ${percent(totals.capRate)}`} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Value, loans and equity use the purchase figures you entered, not today's market value or loan balance.
          </p>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h2 className="text-lg font-semibold">Monthly cash flow by property</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickFormatter={(v) => compactMoney(Number(v))} tickLine={false} axisLine={false} fontSize={12} width={56} />
                    <Tooltip formatter={(v) => money(Number(v))} cursor={{ fill: "var(--secondary)" }} />
                    <Bar dataKey="cashFlow" name="Cash flow" radius={[6, 6, 0, 0]}>
                      {chartData.map((d, i) => (
                        <Cell key={`${d.name}-${i}`} fill={d.cashFlow >= 0 ? "var(--chart-2)" : "var(--negative)"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h2 className="text-lg font-semibold">Where your money is</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                      {chartData.map((d, i) => (
                        <Cell key={`${d.name}-${i}`} fill={colors[i % colors.length] ?? "var(--chart-1)"} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => money(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-muted-foreground">Share of total purchase value.</p>
            </section>
          </div>

          <PropertyTable title="Properties you own" items={owned} />
        </>
      )}

      {evaluating.length > 0 && (
        <PropertyTable
          title="Being evaluated"
          note="Not owned. These are not included in any total above."
          items={evaluating}
        />
      )}
    </div>
  );
}

function PropertyTable({ title, note, items }: { title: string; note?: string; items: SavedProperty[] }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">
        {title} <span className="text-muted-foreground">({items.length})</span>
      </h2>
      {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th scope="col" className="p-4 font-medium">Property</th>
              <th scope="col" className="p-4 font-medium">Price</th>
              <th scope="col" className="p-4 font-medium">Loan</th>
              <th scope="col" className="p-4 font-medium">Cash flow / mo</th>
              <th scope="col" className="p-4 font-medium">Cap rate</th>
              <th scope="col" className="p-4 font-medium">Cash-on-cash</th>
              <th scope="col" aria-label="Actions" className="p-4" />
            </tr>
          </thead>
          <tbody>
            {items.map((p) => {
              const m = calculateMetrics(p.inputs);
              return (
                <tr key={p.id} className="border-b border-border last:border-0">
                  <th scope="row" className="p-4 text-left font-medium">
                    <Link to="/analyzer" search={{ id: p.id }} className="block max-w-[16rem] truncate hover:underline">
                      {p.name}
                    </Link>
                  </th>
                  <td className="tabular p-4">{money(p.inputs.purchasePrice)}</td>
                  <td className="tabular p-4">{money(m.loanAmount)}</td>
                  <td className={cn("tabular p-4 font-semibold", m.monthlyCashFlow >= 0 ? "text-emerald" : "text-negative")}>
                    {money(m.monthlyCashFlow)}
                  </td>
                  <td className="tabular p-4">{percent(m.capRate)}</td>
                  <td className="tabular p-4">{percent(m.cashOnCash)}</td>
                  <td className="p-2">
                    <RowActions property={p} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RowActions({ property }: { property: SavedProperty }) {
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteProperty);
  const deleteMutation = useMutation({
    mutationFn: () => remove({ data: { id: property.id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["properties"] });
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success("Property removed");
    },
    onError: () => toast.error("Could not remove this property"),
  });
  return (
    <div className="flex justify-end gap-1">
      <Button asChild variant="ghost" size="icon" aria-label={`Edit ${property.name}`}>
        <Link to="/analyzer" search={{ id: property.id }}><Pencil /></Link>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Remove ${property.name}`}
        className="text-destructive hover:text-destructive"
        disabled={deleteMutation.isPending}
        onClick={() => {
          if (window.confirm(`Remove "${property.name}"? Its AI reports are deleted too. This cannot be undone.`)) deleteMutation.mutate();
        }}
      >
        <Trash2 />
      </Button>
    </div>
  );
}

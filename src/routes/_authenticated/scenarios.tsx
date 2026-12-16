import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { PROPERTY_LIMIT_MESSAGE } from "@/lib/plans";
import { useState } from "react";

import { AdvancedModel } from "@/components/advanced-model";
import { EmptyProperties } from "@/components/empty-properties";
import { PlanGate } from "@/components/plan-gate";
import { PageError, PageNotFound } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  applyScenario,
  calculateMetrics,
  NO_ADJUSTMENTS,
  SCENARIO_PRESETS,
  type PropertyInputs,
  type PropertyMetrics,
  type ScenarioAdjustments,
} from "@/lib/finance";
import { money, percent } from "@/lib/format";
import { appHead } from "@/lib/head";
import { saveProperty } from "@/lib/properties.functions";
import { savePropertySchema } from "@/lib/property-schema";
import { propertiesQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/scenarios")({
  validateSearch: (s: Record<string, unknown>): { id?: string } => {
    const id = s["id"];
    return typeof id === "string" && id.length > 0 ? { id } : {};
  },
  head: () =>
    appHead(
      "Scenario Analysis",
      "See how a property's returns change if rent, rates or costs move.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(propertiesQuery),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: GatedScenarios,
});

const sliders: {
  key: keyof ScenarioAdjustments;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}[] = [
  { key: "rentChangePct", label: "Rent", min: -30, max: 30, step: 1, unit: "%" },
  { key: "priceChangePct", label: "Purchase price", min: -30, max: 30, step: 1, unit: "%" },
  {
    key: "downPaymentDelta",
    label: "Down payment (share of price)",
    min: -20,
    max: 30,
    step: 1,
    unit: " pts",
  },
  { key: "interestRateDelta", label: "Interest rate", min: -3, max: 3, step: 0.25, unit: " pts" },
  { key: "vacancyDelta", label: "Vacancy", min: -10, max: 20, step: 1, unit: " pts" },
  {
    key: "expenseChangePct",
    label: "Tax, insurance, upkeep and HOA",
    min: -30,
    max: 50,
    step: 1,
    unit: "%",
  },
];

const signed = (n: number, unit: string) => `${n > 0 ? "+" : ""}${n}${unit}`;

interface Row {
  label: string;
  value: (m: PropertyMetrics) => number | null;
  kind: "money" | "percent";
  /** Whether a higher value is good news for the investor. */
  higherIsBetter: boolean;
}

const rows: Row[] = [
  {
    label: "Monthly mortgage",
    value: (m) => m.monthlyMortgage,
    kind: "money",
    higherIsBetter: false,
  },
  {
    label: "Cash needed to buy",
    value: (m) => m.totalCashInvested,
    kind: "money",
    higherIsBetter: false,
  },
  { label: "Net operating income / yr", value: (m) => m.noi, kind: "money", higherIsBetter: true },
  {
    label: "Monthly cash flow",
    value: (m) => m.monthlyCashFlow,
    kind: "money",
    higherIsBetter: true,
  },
  { label: "Cap rate", value: (m) => m.capRate, kind: "percent", higherIsBetter: true },
  {
    label: "Cash-on-cash return",
    value: (m) => m.cashOnCash,
    kind: "percent",
    higherIsBetter: true,
  },
  { label: "First-year ROI", value: (m) => m.roi, kind: "percent", higherIsBetter: true },
  {
    label: "Break-even occupancy",
    value: (m) => m.breakEvenOccupancy,
    kind: "percent",
    higherIsBetter: false,
  },
];

function GatedScenarios() {
  return (
    <PlanGate feature="scenarios">
      <Scenarios />
    </PlanGate>
  );
}

function Scenarios() {
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [adj, setAdj] = useState<ScenarioAdjustments>(NO_ADJUSTMENTS);
  const property = properties.find((p) => p.id === id) ?? properties[0];
  const queryClient = useQueryClient();
  const save = useServerFn(saveProperty);
  const saveMutation = useMutation({
    mutationFn: (payload: ReturnType<typeof savePropertySchema.parse>) => save({ data: payload }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ["properties"] });
      toast.success(`Saved as "${saved.name}"`);
    },
    onError: (error) =>
      toast.error(
        error.message === PROPERTY_LIMIT_MESSAGE
          ? PROPERTY_LIMIT_MESSAGE
          : "Could not save this scenario. Please try again.",
      ),
  });

  if (!property) {
    return (
      <div className="animate-rise">
        <h1 className="text-3xl font-semibold">Scenario analysis</h1>
        <EmptyProperties
          title="Save a property first"
          text="Scenarios test a saved property against changes in rent, rates and costs."
        />
      </div>
    );
  }

  const base = calculateMetrics(property.inputs);
  const scenarioInputs = applyScenario(property.inputs, adj);
  const scenario = calculateMetrics(scenarioInputs);
  const changed = Object.values(adj).some((v) => v !== 0);
  const current = property;

  function saveScenario() {
    const rounded = {} as PropertyInputs;
    for (const key of Object.keys(scenarioInputs) as (keyof PropertyInputs)[]) {
      rounded[key] = Math.round(scenarioInputs[key] * 100) / 100;
    }
    const parsed = savePropertySchema.safeParse({
      name: `${current.name.slice(0, 108)} (scenario)`,
      address: current.address,
      status: "evaluating",
      inputs: rounded,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "This scenario cannot be saved");
      return;
    }
    saveMutation.mutate(parsed.data);
  }

  return (
    <div className="animate-rise">
      <h1 className="text-3xl font-semibold">Scenario analysis</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Test "what if" changes on a saved property. Nothing here changes the saved numbers; saving a
        scenario adds it as a separate property.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="grid gap-2">
            <Label htmlFor="scenario-property">Property</Label>
            <Select
              value={property.id}
              onValueChange={(v) => void navigate({ to: ".", search: { id: v }, replace: true })}
            >
              <SelectTrigger id="scenario-property" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {properties.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {SCENARIO_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant="outline"
                size="sm"
                onClick={() => setAdj(preset.adjustments)}
              >
                {preset.label}
              </Button>
            ))}
            <Button variant="ghost" size="sm" onClick={() => setAdj(NO_ADJUSTMENTS)}>
              Reset
            </Button>
          </div>

          <div className="mt-6 grid gap-6">
            {sliders.map((s) => (
              <div key={s.key}>
                <div className="flex items-baseline justify-between gap-3">
                  <span id={`label-${s.key}`} className="text-sm font-medium">
                    {s.label}
                  </span>
                  <span
                    className="tabular text-sm text-muted-foreground"
                    data-testid={`value-${s.key}`}
                  >
                    {adj[s.key] === 0 ? "No change" : signed(adj[s.key], s.unit)}
                  </span>
                </div>
                <Slider
                  className="mt-3"
                  aria-labelledby={`label-${s.key}`}
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={[adj[s.key]]}
                  onValueChange={(v) => setAdj((prev) => ({ ...prev, [s.key]: v[0] ?? 0 }))}
                />
              </div>
            ))}
          </div>
        </section>

        <section className="min-w-0 self-start rounded-xl border border-border bg-card shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th scope="col" className="p-4 font-medium text-muted-foreground">
                    Metric
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    As saved
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    Scenario
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    Change
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const a = row.value(base);
                  const b = row.value(scenario);
                  const fmt = (v: number | null) =>
                    v === null ? "—" : row.kind === "money" ? money(v) : percent(v);
                  const diff = a !== null && b !== null ? b - a : null;
                  const flat =
                    diff === null || Math.abs(diff) < (row.kind === "money" ? 0.5 : 0.00005);
                  const good = !flat && diff !== null && diff > 0 === row.higherIsBetter;
                  return (
                    <tr key={row.label} className="border-b border-border last:border-0">
                      <th scope="row" className="p-4 text-left font-normal text-muted-foreground">
                        {row.label}
                      </th>
                      <td className="tabular p-4">{fmt(a)}</td>
                      <td className="tabular p-4 font-semibold">{fmt(b)}</td>
                      <td
                        className={cn(
                          "tabular p-4",
                          flat ? "text-muted-foreground" : good ? "text-emerald" : "text-negative",
                        )}
                      >
                        {flat || diff === null
                          ? "—"
                          : row.kind === "money"
                            ? `${diff > 0 ? "+" : "−"}${money(Math.abs(diff))}`
                            : `${diff > 0 ? "+" : "−"}${(Math.abs(diff) * 100).toFixed(2)} pts`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4">
            <p className="text-xs text-muted-foreground">
              {changed
                ? `Saves these numbers as a new property being evaluated. "${current.name}" stays as it is.`
                : "Move a slider to build a scenario you can save."}
            </p>
            <Button
              onClick={saveScenario}
              disabled={!changed || saveMutation.isPending}
              variant="outline"
              size="sm"
            >
              {saveMutation.isPending ? "Saving…" : "Save scenario as new property"}
            </Button>
          </div>
        </section>
      </div>

      <PlanGate feature="advancedModeling" compact>
        <AdvancedModel key={property.id} inputs={scenarioInputs} />
      </PlanGate>
    </div>
  );
}

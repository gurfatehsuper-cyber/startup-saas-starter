import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { PROPERTY_LIMIT_MESSAGE } from "@/lib/plans";

import { PageError, PageNotFound } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { amortizationSchedule, calculateMetrics, DEFAULT_INPUTS, type PropertyInputs } from "@/lib/finance";
import { compactMoney, money, moneyExact, percent } from "@/lib/format";
import { saveProperty } from "@/lib/properties.functions";
import { savePropertySchema, type PropertyStatus, type SavedProperty } from "@/lib/property-schema";
import { propertyQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/analyzer")({
  validateSearch: (s: Record<string, unknown>): { id?: string; status?: "owned" } => {
    const id = s["id"];
    if (typeof id === "string" && id.length > 0) return { id };
    return s["status"] === "owned" ? { status: "owned" } : {};
  },
  loaderDeps: ({ search }) => ({ id: search.id }),
  loader: async ({ context, deps }) => {
    if (deps.id) await context.queryClient.ensureQueryData(propertyQuery(deps.id));
  },
  head: () => ({
    meta: [
      { title: "Property Analyzer — EstateIQ" },
      { name: "description", content: "Enter a property's numbers and see its investment returns instantly." },
      { property: "og:title", content: "Property Analyzer — EstateIQ" },
      { property: "og:description", content: "Enter a property's numbers and see its investment returns instantly." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: AnalyzerPage,
});

function AnalyzerPage() {
  const { id, status } = Route.useSearch();
  return id ? <ExistingProperty key={id} id={id} /> : <Analyzer key={status ?? "new"} {...(status ? { startAs: status } : {})} />;
}

function ExistingProperty({ id }: { id: string }) {
  const { data } = useSuspenseQuery(propertyQuery(id));
  return <Analyzer initial={data} />;
}

type FieldKey = keyof PropertyInputs;
type FormValues = Record<FieldKey, string>;

interface FieldDef {
  key: FieldKey;
  label: string;
  prefix?: string;
  suffix?: string;
  hint?: string;
}

const groups: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Purchase",
    fields: [
      { key: "purchasePrice", label: "Purchase price", prefix: "$" },
      { key: "downPayment", label: "Down payment", prefix: "$" },
      { key: "closingCosts", label: "Closing costs", prefix: "$" },
    ],
  },
  {
    title: "Loan",
    fields: [
      { key: "interestRate", label: "Interest rate", suffix: "%" },
      { key: "loanTermYears", label: "Loan term", suffix: "years" },
    ],
  },
  {
    title: "Income",
    fields: [
      { key: "monthlyRent", label: "Monthly rent", prefix: "$" },
      { key: "vacancyRate", label: "Vacancy rate", suffix: "%", hint: "Share of the year you expect it to sit empty" },
    ],
  },
  {
    title: "Expenses",
    fields: [
      { key: "annualPropertyTax", label: "Property tax", prefix: "$", suffix: "/ yr" },
      { key: "annualInsurance", label: "Insurance", prefix: "$", suffix: "/ yr" },
      { key: "monthlyMaintenance", label: "Maintenance", prefix: "$", suffix: "/ mo" },
      { key: "managementFeePct", label: "Management fee", suffix: "% of rent" },
      { key: "monthlyHoa", label: "HOA fees", prefix: "$", suffix: "/ mo" },
    ],
  },
];

function toForm(inputs: PropertyInputs): FormValues {
  const out = {} as FormValues;
  for (const key of Object.keys(inputs) as FieldKey[]) out[key] = String(inputs[key]);
  return out;
}

function toInputs(values: FormValues): PropertyInputs {
  const out = {} as PropertyInputs;
  for (const key of Object.keys(values) as FieldKey[]) {
    const n = Number(values[key]);
    out[key] = Number.isFinite(n) ? n : 0;
  }
  return out;
}

const pieColors = ["var(--chart-1)", "var(--chart-3)", "var(--chart-5)", "var(--chart-2)", "var(--chart-4)", "var(--chart-6)"];

function Analyzer({ initial, startAs }: { initial?: SavedProperty; startAs?: PropertyStatus }) {
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const save = useServerFn(saveProperty);

  const [name, setName] = useState(initial?.name ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [status, setStatus] = useState<PropertyStatus>(initial?.status ?? startAs ?? "evaluating");
  const [values, setValues] = useState<FormValues>(() => toForm(initial?.inputs ?? DEFAULT_INPUTS));

  const inputs = useMemo(() => toInputs(values), [values]);
  const m = useMemo(() => calculateMetrics(inputs), [inputs]);
  const schedule = useMemo(
    () => amortizationSchedule(m.loanAmount, inputs.interestRate, inputs.loanTermYears),
    [m.loanAmount, inputs.interestRate, inputs.loanTermYears],
  );
  const pieData = m.expenses.filter((e) => e.monthly > 0);
  const totalMonthlyExpenses = m.expenses.reduce((s, e) => s + e.monthly, 0);

  const mutation = useMutation({
    mutationFn: (payload: ReturnType<typeof savePropertySchema.parse>) => save({ data: payload }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ["properties"] });
      toast.success(initial ? "Changes saved" : "Property saved");
      if (!initial) await navigate({ to: ".", search: { id: saved.id }, replace: true });
    },
    onError: (error) => {
      if (error.message === PROPERTY_LIMIT_MESSAGE) {
        toast.error(PROPERTY_LIMIT_MESSAGE, {
          action: { label: "See plans", onClick: () => void navigate({ to: "/settings" }) },
        });
        return;
      }
      toast.error("Could not save this property. Please try again.");
    },
  });

  function onSave() {
    const parsed = savePropertySchema.safeParse({
      ...(initial ? { id: initial.id } : {}),
      name,
      address,
      status,
      inputs,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the numbers you entered");
      return;
    }
    mutation.mutate(parsed.data);
  }

  const positive = m.monthlyCashFlow >= 0;

  return (
    <div className="animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Property Analyzer</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {initial ? "Adjust the numbers and save your changes." : "Enter a property's numbers. Results update as you type."}
          </p>
        </div>
        <Button onClick={onSave} disabled={mutation.isPending} className="bg-emerald text-emerald-foreground hover:bg-emerald/90">
          {mutation.isPending ? "Saving…" : initial ? "Save changes" : "Save property"}
        </Button>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="grid gap-5 self-start">
          <section className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-sm font-semibold">Property</h2>
            <div className="mt-4 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maple Street duplex" maxLength={120} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="address">Address (optional)</Label>
                <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} maxLength={240} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="status">Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v === "owned" ? "owned" : "evaluating")}>
                  <SelectTrigger id="status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="evaluating">Being evaluated</SelectItem>
                    <SelectItem value="owned">I own this property</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>

          {groups.map((g) => (
            <section key={g.title} className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h2 className="text-sm font-semibold">{g.title}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {g.fields.map((f) => (
                  <div key={f.key} className="grid gap-1.5">
                    <Label htmlFor={f.key}>{f.label}</Label>
                    <div className="relative">
                      {f.prefix && (
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{f.prefix}</span>
                      )}
                      <Input
                        id={f.key}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        value={values[f.key]}
                        onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        className={cn("tabular", f.prefix && "pl-7", f.suffix && "pr-16")}
                      />
                      {f.suffix && (
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{f.suffix}</span>
                      )}
                    </div>
                    {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="grid gap-5 self-start">
          <section className="rounded-2xl bg-navy p-6 text-navy-foreground shadow-lift">
            <p className="text-sm text-navy-foreground/70">Monthly cash flow</p>
            <p data-testid="monthly-cash-flow" className={cn("tabular mt-1 font-display text-5xl font-semibold", !positive && "text-negative")}>
              {money(m.monthlyCashFlow)}
            </p>
            <p className="mt-2 text-sm text-navy-foreground/70">
              {money(m.annualCashFlow)} a year after all expenses and the mortgage.
            </p>
          </section>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Result label="Mortgage payment" value={moneyExact(m.monthlyMortgage)} hint={`Loan of ${money(m.loanAmount)}`} />
            <Result label="Net operating income" value={money(m.noi)} hint="Yearly, before the mortgage" />
            <Result label="Cap rate" value={percent(m.capRate)} hint="NOI ÷ purchase price" />
            <Result label="Cash-on-cash return" value={percent(m.cashOnCash)} hint={`On ${money(m.totalCashInvested)} invested`} />
            <Result label="First-year ROI" value={percent(m.roi)} hint="Cash flow plus loan paid down" />
            <Result label="Break-even occupancy" value={percent(m.breakEvenOccupancy, 1)} hint="Occupancy needed to cover costs" />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h2 className="text-sm font-semibold">Where the rent goes each month</h2>
              <p className="mt-1 text-xs text-muted-foreground">Total costs {money(totalMonthlyExpenses)} against {money(m.effectiveGrossIncome / 12)} collected rent.</p>
              {pieData.length === 0 ? (
                <p className="mt-8 text-sm text-muted-foreground">Enter some costs to see the breakdown.</p>
              ) : (
                <>
                  <div className="mt-2 h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} dataKey="monthly" nameKey="label" innerRadius={52} outerRadius={84} paddingAngle={2} stroke="none">
                          {pieData.map((e) => (
                            <Cell key={e.key} fill={pieColors[m.expenses.findIndex((x) => x.key === e.key)] ?? "var(--chart-1)"} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => money(Number(v))} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-2 grid gap-1.5 text-sm">
                    {pieData.map((e) => (
                      <li key={e.key} className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-muted-foreground">
                          <span className="size-2.5 rounded-full" style={{ background: pieColors[m.expenses.findIndex((x) => x.key === e.key)] }} />
                          {e.label}
                        </span>
                        <span className="tabular font-medium">{money(e.monthly)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h2 className="text-sm font-semibold">Loan balance over time</h2>
              <p className="mt-1 text-xs text-muted-foreground">What you still owe at the end of each year.</p>
              {schedule.length === 0 ? (
                <p className="mt-8 text-sm text-muted-foreground">No loan on this purchase.</p>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={schedule} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="balance" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--emerald)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--emerald)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="year" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                      <YAxis tickFormatter={(v) => compactMoney(Number(v))} tickLine={false} axisLine={false} fontSize={12} width={56} stroke="var(--muted-foreground)" />
                      <Tooltip formatter={(v) => money(Number(v))} labelFormatter={(l) => `Year ${l}`} />
                      <Area type="monotone" dataKey="balance" name="Balance" stroke="var(--emerald)" strokeWidth={2} fill="url(#balance)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          <p className="text-xs text-muted-foreground">
            These are estimates from the figures you entered. They are not financial advice and do not guarantee returns.
          </p>
        </div>
      </div>
    </div>
  );
}

function Result({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-card">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="tabular mt-2 font-display text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

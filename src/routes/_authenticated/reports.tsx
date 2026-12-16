import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { EmptyProperties } from "@/components/empty-properties";
import { PlanGate } from "@/components/plan-gate";
import { PageError, PageNotFound } from "@/components/page-states";
import { ReportDownloadButton } from "@/components/report-download";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { calculateMetrics, projectYears } from "@/lib/finance";
import { money, percent } from "@/lib/format";
import { appHead } from "@/lib/head";
import { propertiesQuery, reportsQuery } from "@/lib/queries";
import { reportBlockers, zeroEntries } from "@/lib/report-facts";
import type { AiReport, Verdict } from "@/lib/report-schema";
import { deleteReport, generateReport } from "@/lib/reports.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () =>
    appHead(
      "AI Reports",
      "AI-written commentary on your saved properties, based only on your own numbers.",
    ),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(propertiesQuery),
      context.queryClient.ensureQueryData(reportsQuery),
    ]),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: GatedReports,
});

function GatedReports() {
  return (
    <PlanGate feature="aiReports">
      <Reports />
    </PlanGate>
  );
}

function Reports() {
  const queryClient = useQueryClient();
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const { data: reports } = useSuspenseQuery(reportsQuery);
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? "");
  const [open, setOpen] = useState(reports[0]?.id ?? "");
  const generate = useServerFn(generateReport);
  const chosen = properties.find((p) => p.id === propertyId);
  const missing = chosen ? reportBlockers(chosen.inputs) : [];

  const mutation = useMutation({
    mutationFn: () => generate({ data: { propertyId } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      setOpen(result.report.id);
      toast.success("Report ready");
    },
    onError: () => toast.error("Could not write this report. Please try again."),
  });

  return (
    <div className="animate-rise">
      <h1 className="text-3xl font-semibold">AI Reports</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        A buy or pass assessment, the risks and a 10-year outlook for a saved property. The AI only
        sees the numbers you entered, and every figure is calculated by EstateIQ, not by the AI.
      </p>

      {properties.length === 0 ? (
        <EmptyProperties
          title="Save a property first"
          text="AI reports are written about properties you've saved from the analyzer."
        />
      ) : (
        <>
          <div className="mt-8 rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div className="grid gap-2">
                <Label htmlFor="report-property">Property</Label>
                <Select value={propertyId} onValueChange={setPropertyId}>
                  <SelectTrigger id="report-property" className="w-full">
                    <SelectValue placeholder="Choose a property" />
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
              <Button
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending || !chosen || missing.length > 0}
                className="bg-emerald text-emerald-foreground hover:bg-emerald/90"
              >
                <Sparkles /> {mutation.isPending ? "Writing report…" : "Write AI report"}
              </Button>
            </div>
            {chosen && missing.length > 0 && (
              <p role="alert" className="mt-3 text-sm text-negative">
                This property has no {missing.join(" or ")} yet, so there is nothing to report on.{" "}
                <Link to="/analyzer" search={{ id: chosen.id }} className="font-medium underline">
                  Add it in the analyzer
                </Link>
                .
              </p>
            )}
            {mutation.isPending && (
              <p role="status" className="mt-3 text-sm text-muted-foreground">
                Writing your report. This can take up to a minute.
              </p>
            )}
          </div>

          <h2 className="mt-10 text-lg font-semibold">
            Your reports <span className="text-muted-foreground">({reports.length})</span>
          </h2>
          {reports.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No reports yet. Choose a property above and write your first one.
            </p>
          ) : (
            <Accordion
              type="single"
              collapsible
              value={open}
              onValueChange={setOpen}
              className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3"
            >
              {reports.map((r) => (
                <AccordionItem
                  key={r.id}
                  value={r.id}
                  className="rounded-xl border border-border bg-card px-5 shadow-card"
                >
                  <AccordionTrigger className="min-w-0 gap-4 hover:no-underline">
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block truncate font-medium">{r.propertyName}</span>
                      <span className="block truncate text-sm font-normal text-muted-foreground">
                        {new Date(r.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        · {r.content.headline}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <ReportBody report={r} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </>
      )}
    </div>
  );
}

const verdicts: Record<Verdict, { label: string; className: string }> = {
  buy: { label: "Buy", className: "bg-emerald text-emerald-foreground" },
  borderline: { label: "Borderline", className: "bg-secondary text-foreground" },
  pass: { label: "Pass", className: "bg-destructive text-destructive-foreground" },
};

function ReportBody({ report }: { report: AiReport }) {
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteReport);
  const m = calculateMetrics(report.inputs);
  const years = projectYears(report.inputs);
  const zeros = zeroEntries(report.inputs);
  const { content } = report;
  const verdict = content.verdict ? verdicts[content.verdict] : null;
  const deleteMutation = useMutation({
    mutationFn: () => remove({ data: { id: report.id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success("Report deleted");
    },
    onError: () => toast.error("Could not delete this report"),
  });
  const notes = content.metricNotes;
  const figures = [
    { label: "Monthly cash flow", value: money(m.monthlyCashFlow), note: notes?.cashFlow },
    { label: "Cap rate", value: percent(m.capRate), note: notes?.capRate },
    { label: "First-year ROI", value: percent(m.roi), note: notes?.roi },
    { label: "Cash-on-cash return", value: percent(m.cashOnCash), note: notes?.cashOnCash },
  ];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-2">
      <div>
        <h3 className="font-display text-xl font-semibold">{content.headline}</h3>
        <p className="mt-2 text-sm leading-relaxed text-foreground/85">{content.summary}</p>
      </div>

      {verdict && (
        <section aria-label="Assessment" className="rounded-lg border border-border p-4">
          <p className="flex flex-wrap items-center gap-3 text-sm font-semibold">
            Assessment
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide",
                verdict.className,
              )}
            >
              {verdict.label}
            </span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-foreground/85">
            {content.verdictReasoning}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            An AI opinion based only on the numbers you entered. It knows nothing about the
            location, condition or market.
          </p>
        </section>
      )}

      {zeros.length > 0 && (
        <p role="note" className="rounded-lg bg-secondary p-3 text-sm">
          <span className="font-semibold">Left at zero when this was written:</span>{" "}
          {zeros.join(", ")}. If these have a real cost, the returns below are overstated.
        </p>
      )}

      <section>
        <h4 className="text-sm font-semibold">The numbers explained</h4>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          {figures.map((f) => (
            <div key={f.label} className="rounded-lg bg-secondary p-4">
              <dt className="text-xs text-muted-foreground">{f.label}</dt>
              <dd className="mt-1">
                <span className="tabular block text-lg font-semibold">{f.value}</span>
                {f.note && (
                  <span className="mt-1 block text-sm leading-relaxed text-foreground/85">
                    {f.note}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">
          Purchase price {money(report.inputs.purchasePrice)}. Calculated by EstateIQ from the
          numbers saved when this report was written.
        </p>
      </section>

      <section>
        <h4 className="text-sm font-semibold">10-year outlook</h4>
        {content.projectionNote && (
          <p className="mt-2 text-sm leading-relaxed text-foreground/85">
            {content.projectionNote}
          </p>
        )}
        <div className="mt-3 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th scope="col" className="p-3 font-medium">
                  Year
                </th>
                <th scope="col" className="p-3 font-medium">
                  Cash flow that year
                </th>
                <th scope="col" className="p-3 font-medium">
                  Cash flow so far
                </th>
                <th scope="col" className="p-3 font-medium">
                  Loan balance
                </th>
                <th scope="col" className="p-3 font-medium">
                  Equity
                </th>
              </tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y.year} className="border-b border-border last:border-0">
                  <th scope="row" className="p-3 text-left font-normal text-muted-foreground">
                    {y.year}
                  </th>
                  <td className={cn("tabular p-3", y.annualCashFlow < 0 && "text-negative")}>
                    {money(y.annualCashFlow)}
                  </td>
                  <td
                    className={cn(
                      "tabular p-3 font-semibold",
                      y.cumulativeCashFlow < 0 && "text-negative",
                    )}
                  >
                    {money(y.cumulativeCashFlow)}
                  </td>
                  <td className="tabular p-3">{money(y.loanBalance)}</td>
                  <td className="tabular p-3">{money(y.equity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Assumes rent, costs and the property's value stay exactly as entered. Equity is the
          purchase price less the loan balance. This is arithmetic on your numbers, not a forecast.
        </p>
      </section>

      <div className="grid gap-6 md:grid-cols-3">
        <ReportList title="Strengths" items={content.strengths} />
        <ReportList title="Risks and red flags" items={content.risks} />
        <ReportList title="What to check next" items={content.nextSteps} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="max-w-xl text-xs text-muted-foreground">
          Written by AI from your own entries. It is not financial advice and does not guarantee any
          return.
        </p>
        <div className="flex flex-wrap gap-2">
          <ReportDownloadButton report={report} />
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (window.confirm("Delete this report? This cannot be undone."))
                deleteMutation.mutate();
            }}
          >
            <Trash2 /> Delete report
          </Button>
        </div>
      </div>
    </div>
  );
}

function ReportList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-sm font-semibold">{title}</h4>
      <ul className="mt-2 grid list-disc gap-1.5 pl-4 text-sm text-foreground/85 marker:text-emerald">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

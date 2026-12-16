import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { EmptyProperties } from "@/components/empty-properties";
import { PageError, PageNotFound } from "@/components/page-states";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { calculateMetrics } from "@/lib/finance";
import { money, percent } from "@/lib/format";
import { appHead } from "@/lib/head";
import { propertiesQuery, reportsQuery } from "@/lib/queries";
import type { AiReport } from "@/lib/report-schema";
import { deleteReport, generateReport } from "@/lib/reports.functions";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => appHead("AI Reports", "AI-written commentary on your saved properties, based only on your own numbers."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(propertiesQuery),
      context.queryClient.ensureQueryData(reportsQuery),
    ]),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: Reports,
});

function Reports() {
  const queryClient = useQueryClient();
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const { data: reports } = useSuspenseQuery(reportsQuery);
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? "");
  const [open, setOpen] = useState(reports[0]?.id ?? "");
  const generate = useServerFn(generateReport);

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
        Plain-English commentary on a saved property. The AI only sees the numbers you entered, and every figure is
        calculated by EstateIQ, not by the AI.
      </p>

      {properties.length === 0 ? (
        <EmptyProperties title="Save a property first" text="AI reports are written about properties you've saved from the analyzer." />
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
                disabled={mutation.isPending || !propertyId}
                className="bg-emerald text-emerald-foreground hover:bg-emerald/90"
              >
                <Sparkles /> {mutation.isPending ? "Writing report…" : "Write AI report"}
              </Button>
            </div>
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
            <p className="mt-3 text-sm text-muted-foreground">No reports yet. Choose a property above and write your first one.</p>
          ) : (
            <Accordion type="single" collapsible value={open} onValueChange={setOpen} className="mt-4 grid gap-3">
              {reports.map((r) => (
                <AccordionItem key={r.id} value={r.id} className="rounded-xl border border-border bg-card px-5 shadow-card">
                  <AccordionTrigger className="gap-4 hover:no-underline">
                    <span className="min-w-0 text-left">
                      <span className="block truncate font-medium">{r.propertyName}</span>
                      <span className="block truncate text-sm font-normal text-muted-foreground">
                        {new Date(r.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })} · {r.content.headline}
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

function ReportBody({ report }: { report: AiReport }) {
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteReport);
  const m = calculateMetrics(report.inputs);
  const deleteMutation = useMutation({
    mutationFn: () => remove({ data: { id: report.id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success("Report deleted");
    },
    onError: () => toast.error("Could not delete this report"),
  });
  const figures = [
    ["Purchase price", money(report.inputs.purchasePrice)],
    ["Monthly cash flow", money(m.monthlyCashFlow)],
    ["Cap rate", percent(m.capRate)],
    ["Cash-on-cash", percent(m.cashOnCash)],
  ] as const;

  return (
    <div className="grid gap-6 pb-2">
      <div>
        <h3 className="font-display text-xl font-semibold">{report.content.headline}</h3>
        <p className="mt-2 text-sm leading-relaxed text-foreground/85">{report.content.summary}</p>
      </div>
      <div>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {figures.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-secondary p-3">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="tabular mt-1 text-sm font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">
          Calculated by EstateIQ from the numbers saved when this report was written.
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <ReportList title="Strengths" items={report.content.strengths} />
        <ReportList title="Risks" items={report.content.risks} />
        <ReportList title="What to check next" items={report.content.nextSteps} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="max-w-xl text-xs text-muted-foreground">
          Written by AI from your own entries. It is not financial advice and does not guarantee any return.
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          disabled={deleteMutation.isPending}
          onClick={() => {
            if (window.confirm("Delete this report? This cannot be undone.")) deleteMutation.mutate();
          }}
        >
          <Trash2 /> Delete report
        </Button>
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

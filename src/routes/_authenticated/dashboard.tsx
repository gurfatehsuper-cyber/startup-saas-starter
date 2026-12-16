import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Building2, MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";

import { PageError, PageNotFound } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { calculateMetrics, summarizePortfolio } from "@/lib/finance";
import { money, percent } from "@/lib/format";
import { deleteProperty, setPropertyStatus } from "@/lib/properties.functions";
import type { SavedProperty } from "@/lib/property-schema";
import { propertiesQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — EstateIQ" },
      { name: "description", content: "Your saved properties and portfolio summary." },
      { property: "og:title", content: "Dashboard — EstateIQ" },
      { property: "og:description", content: "Your saved properties and portfolio summary." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(propertiesQuery),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: Dashboard,
});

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

function Dashboard() {
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const summary = summarizePortfolio(properties);
  const owned = properties.filter((p) => p.status === "owned");
  const evaluating = properties.filter((p) => p.status === "evaluating");

  return (
    <div className="animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">A summary of every property you've saved.</p>
        </div>
        <Button asChild className="bg-emerald text-emerald-foreground hover:bg-emerald/90">
          <Link to="/analyzer"><Plus /> Analyze a property</Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Saved properties" value={String(summary.count)} hint={`${summary.ownedCount} owned · ${summary.evaluatingCount} being evaluated`} />
        <Stat label="Total property value" value={money(summary.totalValue)} hint="Sum of purchase prices" />
        <Stat label="Combined monthly rent" value={money(summary.monthlyRent)} />
        <Stat
          label="Monthly cash flow"
          value={money(summary.monthlyCashFlow)}
          hint={`Average cap rate ${percent(summary.averageCapRate)}`}
          {...(summary.count > 0 ? { tone: summary.monthlyCashFlow >= 0 ? ("pos" as const) : ("neg" as const) } : {})}
        />
      </div>

      {properties.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-xl bg-emerald-soft text-accent-foreground">
            <Building2 className="size-6" />
          </span>
          <h2 className="mt-5 text-xl font-semibold">No properties yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Run the numbers on your first property and save it here to track it.
          </p>
          <Button asChild className="mt-6">
            <Link to="/analyzer">Analyze your first property</Link>
          </Button>
        </div>
      ) : (
        <>
          <PropertyGroup title="Properties you own" empty="Nothing marked as owned yet." items={owned} />
          <PropertyGroup title="Being evaluated" empty="No properties under evaluation." items={evaluating} />
        </>
      )}
    </div>
  );
}

function PropertyGroup({ title, empty, items }: { title: string; empty: string; items: SavedProperty[] }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">
        {title} <span className="text-muted-foreground">({items.length})</span>
      </h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {items.map((p) => (
            <PropertyRow key={p.id} property={p} />
          ))}
        </ul>
      )}
    </section>
  );
}

function PropertyRow({ property }: { property: SavedProperty }) {
  const queryClient = useQueryClient();
  const m = calculateMetrics(property.inputs);
  const setStatus = useServerFn(setPropertyStatus);
  const remove = useServerFn(deleteProperty);

  const statusMutation = useMutation({
    mutationFn: (status: "owned" | "evaluating") => setStatus({ data: { id: property.id, status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["properties"] }),
    onError: () => toast.error("Could not update this property"),
  });
  const deleteMutation = useMutation({
    mutationFn: () => remove({ data: { id: property.id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["properties"] });
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success("Property deleted");
    },
    onError: () => toast.error("Could not delete this property"),
  });

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
      <Link to="/analyzer" search={{ id: property.id }} className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))] md:items-center">
        <div className="min-w-0">
          <p className="truncate font-medium">{property.name}</p>
          <p className="truncate text-sm text-muted-foreground">{property.address || "No address"}</p>
        </div>
        <Metric label="Price" value={money(property.inputs.purchasePrice)} />
        <Metric label="Cash flow / mo" value={money(m.monthlyCashFlow)} tone={m.monthlyCashFlow >= 0 ? "pos" : "neg"} />
        <Metric label="Cap rate" value={percent(m.capRate)} />
        <Metric label="Cash-on-cash" value={percent(m.cashOnCash)} />
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${property.name}`} className="shrink-0">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link to="/analyzer" search={{ id: property.id }}>Open in analyzer</Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => statusMutation.mutate(property.status === "owned" ? "evaluating" : "owned")}>
            {property.status === "owned" ? "Move to being evaluated" : "Mark as owned"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => {
              if (window.confirm(`Delete "${property.name}"? This cannot be undone.`)) deleteMutation.mutate();
            }}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: "pos" | "neg" }) {
  return (
    <div className="flex items-baseline justify-between gap-3 md:block">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("tabular text-sm font-semibold md:mt-0.5", tone === "pos" && "text-emerald", tone === "neg" && "text-negative")}>{value}</p>
    </div>
  );
}

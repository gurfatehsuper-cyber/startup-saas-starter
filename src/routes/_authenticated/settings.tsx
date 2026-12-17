import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageError, PageNotFound } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChoosePlan } from "@/hooks/use-choose-plan";
import { getBillingPortalUrl } from "@/lib/billing.functions";
import {
  FREE_SAVED_PROPERTY_LIMIT,
  PAID_PLANS,
  PLAN_LABEL,
  PLAN_MONTHLY_PRICE,
  PLANS,
  type Plan,
} from "@/lib/plans";
import { updateProfile } from "@/lib/profile.functions";
import { billingQuery, profileQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Account Settings — EstateIQ" },
      { name: "description", content: "Manage your EstateIQ profile." },
      { property: "og:title", content: "Account Settings — EstateIQ" },
      { property: "og:description", content: "Manage your EstateIQ profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { checkout?: "success" } =>
    s["checkout"] === "success" ? { checkout: "success" } : {},
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(profileQuery),
      context.queryClient.ensureQueryData(billingQuery),
    ]),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: SettingsPage,
});

const PLAN_INCLUDES: Record<Plan, string[]> = {
  free: ["Investment calculator and metrics", `${FREE_SAVED_PROPERTY_LIMIT} saved property`],
  pro: [
    "Unlimited saved properties",
    "AI investment reports",
    "Property comparison",
    "Scenario analysis",
  ],
  premium: [
    "Everything in Pro",
    "Advanced AI investment assistant",
    "Portfolio analytics",
    "PDF report exports",
    "Advanced 10-year financial modeling",
  ],
};

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

function PlanSection() {
  const { checkout } = Route.useSearch();
  const { data: loaded } = useSuspenseQuery(billingQuery);
  // After paying, the plan switches once the payment service confirms it, so keep checking briefly.
  const confirming = checkout === "success" && loaded.plan === "free";
  const { data: billing = loaded } = useQuery({
    ...billingQuery,
    refetchInterval: confirming ? 2000 : false,
  });
  const choose = useChoosePlan(billing.plan);
  const portal = useServerFn(getBillingPortalUrl);
  // Browsers only allow a new tab during the click itself, so the tab is opened first and
  // pointed at the billing page once its short-lived link arrives.
  const [portalLink, setPortalLink] = useState<string | null>(null);
  const manage = useMutation({
    mutationFn: async (tab: Window | null) => {
      try {
        const result = await portal();
        if (!result.ok) throw new Error(result.error);
        if (tab && !tab.closed) {
          tab.location.replace(result.url);
          return null;
        }
        return result.url;
      } catch (error) {
        tab?.close();
        throw error;
      }
    },
    onSuccess: (blockedUrl) => setPortalLink(blockedUrl),
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Could not open billing. Please try again.",
      ),
  });
  function openBilling() {
    setPortalLink(null);
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    manage.mutate(tab);
  }
  const paid = billing.plan !== "free";

  return (
    <section
      className="mt-5 rounded-xl border border-border bg-card p-6 shadow-card"
      aria-labelledby="plan-heading"
    >
      <h2 id="plan-heading" className="text-sm font-semibold">
        Plan
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        You're on the{" "}
        <span className="font-medium text-foreground">{PLAN_LABEL[billing.plan]}</span> plan.
        {paid && billing.periodEnd && (
          <>
            {" "}
            {billing.endsAtPeriodEnd ? "It ends on" : "It renews on"} {longDate(billing.periodEnd)}.
          </>
        )}
      </p>
      {billing.ownerAccess && (
        <p role="status" className="mt-3 rounded-lg bg-emerald-soft px-3 py-2 text-sm">
          Owner access — all Premium tools are free. No subscription is required.
        </p>
      )}
      {confirming && (
        <p role="status" className="mt-3 rounded-lg bg-emerald-soft px-3 py-2 text-sm">
          Thanks! We're confirming your payment. This usually takes a few seconds.
        </p>
      )}
      {billing.pastDue && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 px-3 py-2 text-sm">
          Your last payment didn't go through. Update your card under Manage billing to keep your
          plan.
        </p>
      )}

      <ul className="mt-5 grid gap-3 sm:grid-cols-3">
        {PLANS.map((plan) => {
          const current = plan === billing.plan;
          const paidPlan = PAID_PLANS.find((p) => p === plan);
          return (
            <li
              key={plan}
              className={cn(
                "flex flex-col rounded-lg border p-4",
                current ? "border-emerald bg-emerald-soft/40" : "border-border",
              )}
            >
              <p className="text-sm font-semibold">{PLAN_LABEL[plan]}</p>
              <p className="tabular mt-1 text-sm text-muted-foreground">
                ${PLAN_MONTHLY_PRICE[plan]}/month
              </p>
              <ul className="mt-3 flex-1 space-y-1 text-xs text-muted-foreground">
                {PLAN_INCLUDES[plan].map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {current ? (
                <p className="mt-4 text-xs font-medium text-emerald">Current plan</p>
              ) : paidPlan && !billing.endsAtPeriodEnd && !billing.ownerAccess ? (
                <Button
                  size="sm"
                  className="mt-4"
                  disabled={choose.isPending}
                  onClick={() => choose.mutate(paidPlan)}
                >
                  {paid ? "Switch to" : "Upgrade to"} {PLAN_LABEL[plan]}
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>

      {paid && !billing.ownerAccess && (
        <div className="mt-5">
          <Button variant="outline" disabled={manage.isPending} onClick={openBilling}>
            {manage.isPending ? "Opening…" : "Manage billing"}
          </Button>
          {portalLink && (
            <p role="status" className="mt-3 rounded-lg bg-emerald-soft px-3 py-2 text-sm">
              Your browser blocked the new tab.{" "}
              <a
                href={portalLink}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline"
                onClick={() => setPortalLink(null)}
              >
                Open your billing page
              </a>
            </p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Cancel, change your card or download invoices. If you cancel, you keep your plan until
            the paid period ends.
          </p>
        </div>
      )}
    </section>
  );
}

function SettingsPage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const update = useServerFn(updateProfile);
  const [displayName, setDisplayName] = useState(profile.displayName);

  const mutation = useMutation({
    mutationFn: () => update({ data: { displayName } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile saved");
    },
    onError: () => toast.error("Could not save your profile"),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    mutation.mutate();
  }

  return (
    <div className="animate-rise max-w-3xl">
      <h1 className="text-3xl font-semibold">Account Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">Manage your profile.</p>

      <form
        onSubmit={onSubmit}
        className="mt-8 grid max-w-xl gap-4 rounded-xl border border-border bg-card p-6 shadow-card"
      >
        <h2 className="text-sm font-semibold">Profile</h2>
        <div className="grid gap-1.5">
          <Label htmlFor="display-name">Name</Label>
          <Input
            id="display-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={80}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={profile.email} readOnly disabled />
        </div>
        <div>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>

      <PlanSection />
    </div>
  );
}

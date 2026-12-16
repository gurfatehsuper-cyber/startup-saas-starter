import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { canUse, PLAN_LABEL, PLAN_MONTHLY_PRICE, requiredPlan, type Feature } from "@/lib/plans";
import { billingQuery } from "@/lib/queries";

const FEATURE_NAME: Record<Feature, string> = {
  aiReports: "AI Reports",
  comparison: "Property comparison",
  scenarios: "Scenario analysis",
  portfolio: "Portfolio analytics",
};

/** Shows the page when the plan includes it, otherwise explains which plan does. */
export function PlanGate({ feature, children }: { feature: Feature; children: ReactNode }) {
  const { data: billing } = useSuspenseQuery(billingQuery);
  if (canUse(billing.plan, feature)) return <>{children}</>;
  const plan = requiredPlan(feature);
  return (
    <div className="animate-rise mx-auto max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-card">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-soft text-accent-foreground">
        <Lock className="size-5" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold">{FEATURE_NAME[feature]} is on the {PLAN_LABEL[plan]} plan</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        You're on {PLAN_LABEL[billing.plan]}. Upgrade to {PLAN_LABEL[plan]} for ${PLAN_MONTHLY_PRICE[plan]}/month to use it.
      </p>
      <Button asChild className="mt-6 bg-emerald text-emerald-foreground hover:bg-emerald/90">
        <Link to="/settings">See plans</Link>
      </Button>
    </div>
  );
}

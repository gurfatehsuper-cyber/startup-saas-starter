import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { currentSubscription, hasOwnerAccess, loadSubscriptions } from "./billing.server";
import { getPaddleEnvironment } from "./paddle-env";
import { getPaddleClient, resolvePriceId } from "./paddle.server";
import { PAID_PLANS, PLAN_PRICE_ID, PLAN_PRODUCT_ID, type Plan } from "./plans";

export interface Billing {
  plan: Plan;
  ownerAccess: boolean;
  /** True when a failed renewal is being retried. */
  pastDue: boolean;
  /** True when the plan ends at periodEnd instead of renewing. */
  endsAtPeriodEnd: boolean;
  periodEnd: string | null;
}

export const getBilling = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Billing> => {
    if (await hasOwnerAccess(context.supabase, context.userId)) {
      return { plan: "premium", ownerAccess: true, pastDue: false, endsAtPeriodEnd: false, periodEnd: null };
    }
    const sub = currentSubscription(await loadSubscriptions(context.supabase, context.userId));
    if (!sub) return { plan: "free", ownerAccess: false, pastDue: false, endsAtPeriodEnd: false, periodEnd: null };
    const plan = PAID_PLANS.find((p) => PLAN_PRODUCT_ID[p] === sub.product_id) ?? "free";
    return {
      plan,
      ownerAccess: false,
      pastDue: sub.status === "past_due",
      endsAtPeriodEnd: sub.status === "canceled" || sub.cancel_at_period_end,
      periodEnd: sub.current_period_end,
    };
  });

const planInput = (d: unknown) => z.object({ plan: z.enum(PAID_PLANS) }).parse(d);

/** The checkout needs the provider's own id for a plan's price, which differs between test and live. */
export const getCheckoutPrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(planInput)
  .handler(async ({ data, context }) => {
    if (await hasOwnerAccess(context.supabase, context.userId)) {
      return { ok: false as const, error: "Your owner account already has all Premium tools free." };
    }
    try {
      return { ok: true as const, priceId: await resolvePriceId(getPaddleEnvironment(), PLAN_PRICE_ID[data.plan]) };
    } catch (error) {
      console.error("getCheckoutPrice", error);
      return { ok: false as const, error: "Checkout is not available right now. Please try again." };
    }
  });

/** Moves an existing subscriber between Pro and Premium, charging or crediting the difference now. */
export const changePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(planInput)
  .handler(async ({ data, context }) => {
    if (await hasOwnerAccess(context.supabase, context.userId)) {
      return { ok: false as const, error: "Your owner account already has all Premium tools free." };
    }
    const sub = currentSubscription(await loadSubscriptions(context.supabase, context.userId));
    if (!sub || sub.status === "canceled") {
      return { ok: false as const, error: "You don't have a subscription to change." };
    }
    if (sub.product_id === PLAN_PRODUCT_ID[data.plan]) {
      return { ok: false as const, error: "You're already on this plan." };
    }
    try {
      const env = getPaddleEnvironment();
      const priceId = await resolvePriceId(env, PLAN_PRICE_ID[data.plan]);
      await getPaddleClient(env).subscriptions.update(sub.paddle_subscription_id, {
        items: [{ priceId, quantity: 1 }],
        prorationBillingMode: "prorated_immediately",
      });
      return { ok: true as const };
    } catch (error) {
      console.error("changePlan", error);
      return { ok: false as const, error: "Could not change your plan. Please try again." };
    }
  });

/** A short-lived link to the page where a subscriber cancels, changes card or downloads invoices. */
export const getBillingPortalUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sub = currentSubscription(await loadSubscriptions(context.supabase, context.userId));
    if (!sub) return { ok: false as const, error: "You don't have a subscription to manage." };
    try {
      const session = await getPaddleClient(getPaddleEnvironment()).customerPortalSessions.create(
        sub.paddle_customer_id,
        [sub.paddle_subscription_id],
      );
      return { ok: true as const, url: session.urls.general.overview };
    } catch (error) {
      console.error("getBillingPortalUrl", error);
      return { ok: false as const, error: "Could not open billing. Please try again." };
    }
  });

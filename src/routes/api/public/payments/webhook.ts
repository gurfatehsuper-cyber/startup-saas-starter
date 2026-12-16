import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import type { PaddleEnv } from "@/lib/paddle-env";
import { EventName, verifyWebhook } from "@/lib/paddle.server";

// Called by the payment provider, never by the app. There is no session here:
// the request is trusted only after its signature is verified.

const itemSchema = z.object({
  price: z.object({ importMeta: z.object({ externalId: z.string().nullish() }).nullish() }),
  product: z.object({ importMeta: z.object({ externalId: z.string().nullish() }).nullish() }).nullish(),
});

const subscriptionSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  status: z.string(),
  items: z.array(itemSchema).min(1),
  currentBillingPeriod: z.object({ startsAt: z.string(), endsAt: z.string() }).nullish(),
  scheduledChange: z.object({ action: z.string() }).nullish(),
  customData: z.object({ userId: z.string().uuid() }).partial().nullish(),
});

async function saveSubscription(raw: unknown, env: PaddleEnv, created: boolean) {
  const parsed = subscriptionSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("payments webhook: unexpected subscription shape", parsed.error.issues);
    return;
  }
  const sub = parsed.data;
  const item = sub.items[0];
  const priceId = item?.price.importMeta?.externalId;
  const productId = item?.product?.importMeta?.externalId;
  if (!priceId || !productId) {
    console.warn("payments webhook: missing importMeta.externalId", { subscription: sub.id });
    return;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const values = {
    product_id: productId,
    price_id: priceId,
    status: sub.status,
    current_period_start: sub.currentBillingPeriod?.startsAt ?? null,
    current_period_end: sub.currentBillingPeriod?.endsAt ?? null,
    cancel_at_period_end: sub.scheduledChange?.action === "cancel",
  };

  const userId = sub.customData?.userId;
  // An update can arrive before the "created" notice; with a billing period it is safe to save in full.
  if (created || (userId && sub.currentBillingPeriod)) {
    if (!userId) {
      console.error("payments webhook: subscription without a user", { subscription: sub.id });
      return;
    }
    const { error } = await supabaseAdmin.from("subscriptions").upsert(
      { ...values, user_id: userId, paddle_subscription_id: sub.id, paddle_customer_id: sub.customerId, environment: env },
      { onConflict: "paddle_subscription_id" },
    );
    if (error) throw error;
    return;
  }

  // A cancelled subscription keeps its paid-through date so access lasts until then.
  const { current_period_start, current_period_end, ...rest } = values;
  const patch = sub.currentBillingPeriod ? values : rest;
  void current_period_start;
  void current_period_end;
  const { error } = await supabaseAdmin
    .from("subscriptions")
    .update(patch)
    .eq("paddle_subscription_id", sub.id)
    .eq("environment", env);
  if (error) throw error;
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const env = z.enum(["sandbox", "live"]).safeParse(new URL(request.url).searchParams.get("env"));
        if (!env.success) return new Response("Unknown environment", { status: 400 });

        let event;
        try {
          event = await verifyWebhook(request, env.data);
        } catch (error) {
          console.error("payments webhook: verification failed", error);
          return new Response("Invalid signature", { status: 401 });
        }

        try {
          switch (event.eventType) {
            case EventName.SubscriptionCreated:
              await saveSubscription(event.data, env.data, true);
              break;
            case EventName.SubscriptionUpdated:
            case EventName.SubscriptionCanceled:
              await saveSubscription(event.data, env.data, false);
              break;
            default:
              break;
          }
          return Response.json({ received: true });
        } catch (error) {
          console.error("payments webhook: could not save", error);
          return new Response("Could not save", { status: 500 });
        }
      },
    },
  },
});

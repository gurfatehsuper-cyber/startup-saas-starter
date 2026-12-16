import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { changePlan, getCheckoutPrice } from "@/lib/billing.functions";
import { initializePaddle, openPaddleCheckout } from "@/lib/paddle";
import { PLAN_LABEL, type PaidPlan, type Plan } from "@/lib/plans";

/** Starts checkout for someone on Free, or switches an existing subscriber between paid plans. */
export function useChoosePlan(currentPlan: Plan) {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const queryClient = useQueryClient();
  const price = useServerFn(getCheckoutPrice);
  const change = useServerFn(changePlan);

  return useMutation({
    mutationFn: async (plan: PaidPlan) => {
      if (currentPlan !== "free") {
        const result = await change({ data: { plan } });
        if (!result.ok) throw new Error(result.error);
        return { changedTo: plan };
      }
      const [resolved] = await Promise.all([price({ data: { plan } }), initializePaddle()]);
      if (!resolved.ok) throw new Error(resolved.error);
      openPaddleCheckout({
        items: [{ priceId: resolved.priceId, quantity: 1 }],
        ...(user.email ? { customer: { email: user.email } } : {}),
        customData: { userId: user.id },
        settings: {
          displayMode: "overlay",
          successUrl: `${window.location.origin}/settings?checkout=success`,
          allowLogout: false,
          variant: "one-page",
        },
      });
      return { changedTo: null };
    },
    onSuccess: async ({ changedTo }) => {
      if (!changedTo) return;
      toast.success(`Switching you to ${PLAN_LABEL[changedTo]}. This can take a few seconds.`);
      // The plan changes once the payment service confirms it.
      await new Promise((resolve) => setTimeout(resolve, 4000));
      await queryClient.invalidateQueries({ queryKey: ["billing"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not start checkout"),
  });
}

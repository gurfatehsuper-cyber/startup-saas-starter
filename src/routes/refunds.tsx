import { createFileRoute, Link } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/legal-page";
import { publicHead } from "@/lib/head";

export const Route = createFileRoute("/refunds")({
  head: () =>
    publicHead(
      "Refund Policy",
      "EstateIQ offers a 30-day money-back guarantee. Learn how to request a subscription refund through Paddle.",
    ),
  component: RefundPage,
});

function RefundPage() {
  return (
    <LegalPage
      title="Refund Policy"
      intro="This policy explains refund requests for EstateIQ subscriptions sold by Gurfateh Sandhu through Paddle."
    >
      <LegalSection title="30-day money-back guarantee">
        <p>
          If you are not satisfied with your EstateIQ purchase, you can request a full refund within
          30 calendar days of your order date. This applies to Pro and Premium subscription charges,
          including a renewal charge when the request is made within 30 days of that charge.
        </p>
      </LegalSection>

      <LegalSection title="How to request a refund">
        <p>
          Refunds are processed by Paddle, EstateIQ's payment provider and Merchant of Record. Visit
          {` `}
          <a
            href="https://paddle.net"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald underline"
          >
            paddle.net
          </a>
          {` `}and look up your order using the email address and order details on your receipt. You
          can also contact Gurfateh Sandhu using the seller contact details supplied with your order
          for help with a request.
        </p>
        <p>
          Include the order number, the email used at checkout and the reason for your request so
          the purchase can be found quickly. Paddle will confirm whether the refund has been
          approved and when it has been issued.
        </p>
      </LegalSection>

      <LegalSection title="After a refund">
        <p>
          Refunds are returned through the original payment method where possible. Your bank or card
          provider may take additional time to show the credit. A refunded paid plan may be changed
          to Free, and paid-only features may no longer be available.
        </p>
      </LegalSection>

      <LegalSection title="Cancelling is separate from a refund">
        <p>
          Cancelling stops future renewals. You normally keep paid access until the end of the
          current paid billing period. You can cancel through Account Settings → Manage billing. A
          cancellation does not prevent you from also requesting an eligible refund under this
          policy.
        </p>
        <p>
          Paddle's{` `}
          <a
            href="https://www.paddle.com/legal/refund-policy"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald underline"
          >
            Refund Policy
          </a>
          {` `}and Buyer Terms also apply to order handling. Nothing in this policy removes a
          statutory right you may have. See our{" "}
          <Link to="/terms" className="font-medium text-emerald underline">
            Terms &amp; Conditions
          </Link>{" "}
          for subscription terms.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

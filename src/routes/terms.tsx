import { createFileRoute, Link } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/legal-page";
import { publicHead } from "@/lib/head";

export const Route = createFileRoute("/terms")({
  head: () =>
    publicHead(
      "Terms & Conditions",
      "The terms for using EstateIQ, including subscriptions, acceptable use, AI-generated content and Paddle's role as Merchant of Record.",
    ),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      intro="These terms are an agreement between you and Gurfateh Sandhu, the seller of EstateIQ. By accessing or continuing to use EstateIQ, you agree to them."
    >
      <LegalSection title="1. The service">
        <p>
          EstateIQ provides rental-property calculators, saved analyses, comparisons, portfolio
          tools, scenario modeling and AI-generated reports and assistant responses. Calculations
          use the information you enter. EstateIQ does not inspect properties, verify market data or
          provide professional investment, legal, tax or financial advice.
        </p>
        <p>
          You must be legally able to enter this agreement. If you use EstateIQ for an organization,
          you confirm that you have authority to bind that organization.
        </p>
      </LegalSection>

      <LegalSection title="2. Accounts and acceptable use">
        <p>
          Keep your sign-in credentials confidential and provide accurate, current information. You
          are responsible for activity under your account. Tell us if you suspect unauthorized
          access.
        </p>
        <p>You must not misuse EstateIQ. In particular, you must not:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Use it unlawfully, fraudulently, to send spam, or to infringe another person's
            intellectual property or privacy.
          </li>
          <li>
            Introduce malware, probe or disrupt security, scrape the service, or attempt to access
            another user's data.
          </li>
          <li>
            Reverse engineer the service except where law permits it, bypass plan or technical
            limits, or resell or redistribute access.
          </li>
          <li>
            Use the AI features to create illegal content, deceptive deepfakes, hate speech or
            malware, or to attempt to bypass model safeguards.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Your information and content">
        <p>
          You retain your rights in the property information, prompts and other content you submit.
          You give Gurfateh Sandhu a limited, non-exclusive right to host and process that content
          only to provide, secure and improve EstateIQ. You must have the right to submit it.
        </p>
        <p>
          You are responsible for your prompts, how you use AI outputs, checking their accuracy and
          making sure your input content does not infringe anyone's rights. If a rights holder
          believes content infringes their rights, they can contact the seller using the contact
          details supplied with an EstateIQ order. We may remove or restrict infringing content and
          suspend repeat infringers.
        </p>
      </LegalSection>

      <LegalSection title="4. AI-generated reports and answers">
        <p>
          AI outputs may be incomplete or inaccurate. They are based on the property figures and
          questions supplied through EstateIQ; they do not establish a property's condition, market
          value, future rent or investment performance. Verify figures and assumptions before acting
          on them. AI outputs are not suitable as regulated professional advice without review by a
          qualified professional.
        </p>
        <p>
          Between you and Gurfateh Sandhu, your AI outputs are yours to use, subject to the rights
          of others and any applicable law. Similar outputs may be generated for other users. We may
          filter prompts or outputs, refuse a response, remove content or suspend accounts to
          enforce these terms, protect users or comply with law.
        </p>
      </LegalSection>

      <LegalSection title="5. Plans, payments and Paddle">
        <p>
          EstateIQ offers a Free plan and paid monthly Pro and Premium subscriptions. The features
          and price shown when you select a plan apply to that subscription. Paid plans renew
          monthly until cancelled.
        </p>
        <p>
          Payment, billing, tax, cancellation and refund mechanics are governed by Paddle's{` `}
          <a
            href="https://www.paddle.com/legal/checkout-buyer-terms"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald underline"
          >
            Buyer Terms
          </a>
          . Our{" "}
          <Link to="/refunds" className="font-medium text-emerald underline">
            Refund Policy
          </Link>{" "}
          explains how to request a refund.
        </p>
        <p>
          Our order process is conducted by our online reseller Paddle.com. Paddle.com is the
          Merchant of Record for all our orders. Paddle provides all customer service inquiries and
          handles returns.
        </p>
      </LegalSection>

      <LegalSection title="6. Intellectual property and licence">
        <p>
          Gurfateh Sandhu retains ownership of EstateIQ and its software, documentation, branding
          and other intellectual property. We grant you a limited, non-exclusive, non-transferable,
          revocable right to use EstateIQ within your selected plan and these terms. No ownership of
          the service transfers to you.
        </p>
      </LegalSection>

      <LegalSection title="7. Availability, warranties and liability">
        <p>
          We may change or discontinue features and do not guarantee uninterrupted, timely, secure
          or error-free performance. To the fullest extent permitted by law, EstateIQ is provided
          “as is” and “as available”, and implied warranties of merchantability, fitness for a
          particular purpose and non-infringement are disclaimed.
        </p>
        <p>
          To the fullest extent permitted by law, Gurfateh Sandhu is not liable for indirect,
          incidental, special or consequential damages, or loss of profits, data or goodwill.
          Aggregate liability arising from EstateIQ is capped at the fees you paid for EstateIQ in
          the 12 months before the event giving rise to the claim. These limits do not exclude
          liability for fraud, death, personal injury or any other liability that cannot legally be
          excluded or limited.
        </p>
      </LegalSection>

      <LegalSection title="8. Indemnity">
        <p>
          You agree to indemnify Gurfateh Sandhu against third-party claims and reasonable losses
          arising from content you submit, your unlawful use of EstateIQ, or your material breach of
          these terms, except to the extent caused by our own unlawful conduct.
        </p>
      </LegalSection>

      <LegalSection title="9. Suspension and termination">
        <p>
          You may stop using EstateIQ or cancel a paid subscription at any time. We may suspend or
          terminate access for material breach, non-payment, security or fraud risk, repeated or
          serious policy violations, or where required by law. Where practical, we will explain the
          reason and allow time to resolve a remediable breach.
        </p>
        <p>
          When access ends, your right to use EstateIQ ends. Paid access continues until the end of
          an already paid billing period unless Paddle approves a refund or the law requires
          otherwise. You should export information you need before closing your account. Data may
          then be deleted in line with our Privacy Notice.
        </p>
      </LegalSection>

      <LegalSection title="10. General terms">
        <p>
          You may not assign this agreement without our consent. Gurfateh Sandhu may assign it in
          connection with a merger, acquisition or sale of assets. Neither party is liable for delay
          caused by events beyond its reasonable control. If a provision is unenforceable, the
          remaining provisions continue to apply.
        </p>
        <p>
          The laws of the jurisdiction where Gurfateh Sandhu is established govern these terms,
          without removing any mandatory consumer protections that apply where you live. Courts with
          jurisdiction over the seller's location will hear disputes unless applicable consumer law
          gives you the right to bring them elsewhere.
        </p>
        <p>
          Questions about these terms can be sent to Gurfateh Sandhu using the seller contact
          details supplied with an EstateIQ order. Continued use after an updated version takes
          effect constitutes acceptance of the update.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

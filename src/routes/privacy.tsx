import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/legal-page";
import { publicHead } from "@/lib/head";

export const Route = createFileRoute("/privacy")({
  head: () =>
    publicHead(
      "Privacy Notice",
      "How Gurfateh Sandhu and EstateIQ collect, use, share and protect account, property, payment and website-visit information.",
    ),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Notice"
      intro="Gurfateh Sandhu is the seller of EstateIQ and the data controller for the personal data described in this notice. This means Gurfateh Sandhu decides why and how that information is processed."
    >
      <LegalSection title="1. Information we collect and why">
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead className="bg-secondary">
              <tr>
                <th scope="col" className="p-3 font-semibold">
                  Category
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Examples
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Why we use it
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                [
                  "Account and profile",
                  "Name, email address, login credentials and sign-in provider identifiers",
                  "Create and secure your account, authenticate you and provide support",
                ],
                [
                  "Property and portfolio",
                  "Property names, addresses, prices, rent, loan and expense assumptions, ownership status and saved scenarios",
                  "Calculate results, save your work, compare properties and provide portfolio features",
                ],
                [
                  "AI content",
                  "AI reports, assistant questions and answers, and the property figures supplied with them",
                  "Generate and save the reports and conversations you request",
                ],
                [
                  "Support and transactions",
                  "Support messages, plan, subscription status and order references",
                  "Provide customer support, manage subscriptions and maintain business records",
                ],
                [
                  "Usage and device",
                  "Pages visited, referring page, country, browser, operating system, device type, time on page, page speed, errors and clicks",
                  "Keep the service secure, prevent fraud, diagnose problems and improve EstateIQ",
                ],
                [
                  "Technical identifiers",
                  "IP address and device or session identifiers when processed by hosting, security or sign-in providers",
                  "Deliver the service, authenticate requests and protect against abuse",
                ],
              ].map(([category, examples, purpose]) => (
                <tr key={category} className="border-t border-border align-top">
                  <th scope="row" className="p-3 font-medium">
                    {category}
                  </th>
                  <td className="p-3">{examples}</td>
                  <td className="p-3">{purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          You provide account, profile, property and AI content directly. Usage and technical
          information is generated when you use the site. Payment card and bank details are
          collected by Paddle at checkout rather than by EstateIQ.
        </p>
      </LegalSection>

      <LegalSection title="2. Legal bases">
        <p>Depending on the processing and the law that applies, we rely on:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Contract performance:</strong> to create your account, save your work, provide
            calculations, AI features and subscriptions.
          </li>
          <li>
            <strong>Legitimate interests:</strong> to secure and improve EstateIQ, prevent fraud,
            diagnose errors and understand how the service is used, balanced against your rights.
          </li>
          <li>
            <strong>Legal obligations:</strong> to keep transaction, tax and accounting records and
            respond to lawful requests.
          </li>
          <li>
            <strong>Consent:</strong> where a particular sign-in, analytics or marketing activity
            requires it. You can withdraw consent for future processing.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Who receives information">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Lovable:</strong> provides EstateIQ's hosting, database, authentication
            infrastructure, visitor analytics and AI Gateway. Property inputs and AI questions are
            processed through Lovable's AI Gateway to produce the reports and answers you request.
          </li>
          <li>
            <strong>Paddle:</strong> acts as Merchant of Record for selling EstateIQ, managing
            subscriptions, processing payments, handling tax compliance, invoicing and refunds.
            Paddle receives the customer and order information needed for those purposes.
          </li>
          <li>
            <strong>Sign-in providers:</strong> if you choose Google or Lovable sign-in, that
            provider processes sign-in information to authenticate you under its own privacy terms.
          </li>
          <li>
            <strong>Service providers:</strong> providers that support hosting, analytics,
            communications or customer support receive only the information needed for their work.
          </li>
          <li>
            <strong>Professional advisers and authorities:</strong> legal or accounting advisers,
            and regulators, courts or law enforcement where disclosure is legally required or
            necessary to protect rights and safety.
          </li>
        </ul>
        <p>We do not sell your property portfolio or account information.</p>
      </LegalSection>

      <LegalSection title="4. Lovable visitor analytics">
        <p>
          Lovable's analytics uses no cookies, stores nothing on the visitor's device, doesn't keep
          IP addresses and doesn't identify visitors. Lovable collects this data for us.{` `}
          <a
            href="https://lovable.dev/privacy"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald underline"
          >
            Lovable's privacy policy
          </a>
          {` `}explains how it handles it.
        </p>
        <p>
          On this site it records the pages visited, where visitors came from, their country,
          browser, operating system and device type, how long they stay, how fast pages load,
          errors, and which buttons and links they click. Detailed data is kept for 90 days and
          daily summaries for a year.
        </p>
        <p>
          We record clicks and other actions for every visitor, unless your browser sends a Global
          Privacy Control signal. We count basic visit statistics for every visitor: pages visited,
          time on page, page speed and errors. This uses no cookies and doesn't identify you.
        </p>
      </LegalSection>

      <LegalSection title="5. Cookies and browser storage">
        <p>
          Our hosting provider sets one strictly necessary cookie. It makes sure every page you load
          comes from the same version of the site. It holds no information about you and expires
          within 7 days.
        </p>
        <p>
          EstateIQ stores your sign-in session in your browser's local storage so you can remain
          signed in. This is essential account storage, not advertising storage, and signing out
          removes the session. Google, Lovable or Paddle may use their own cookies or similar
          technologies when you use their sign-in or checkout pages; their own privacy notices
          explain those practices.
        </p>
        <p>
          Lovable's visitor analytics uses no cookies as described above. EstateIQ does not
          currently use advertising cookies or advertising pixels.
        </p>
      </LegalSection>

      <LegalSection title="6. Retention">
        <p>
          We keep account, profile, property, report and assistant information while your account is
          active and as needed afterwards to provide exports, resolve disputes, maintain security
          and meet legal obligations. When information is no longer needed, it is deleted or
          anonymised. Transaction and accounting records may be kept for the period required by tax
          and financial law. Lovable analytics retention is described above.
        </p>
      </LegalSection>

      <LegalSection title="7. Your rights">
        <p>
          Depending on where you live, you may have rights to access, correct, delete, restrict or
          object to processing of your personal data, receive a portable copy, withdraw consent and
          complain to a data-protection or privacy authority. Where GDPR or UK GDPR applies, we
          respond to a valid request within one month, subject to any lawful extension.
        </p>
        <p>
          To exercise a right, contact Gurfateh Sandhu using the seller contact details supplied
          with an EstateIQ order. We may need to verify your identity before completing a request.
          You can also correct your profile and delete individual properties and reports inside
          EstateIQ.
        </p>
      </LegalSection>

      <LegalSection title="8. Security and international processing">
        <p>
          We use appropriate technical and organisational measures, including encrypted connections,
          access controls and owner-restricted database rules. No online service can guarantee
          absolute security.
        </p>
        <p>
          Our service providers may process information outside your country, including outside the
          UK or EEA. Where required, international transfers use an applicable safeguard such as an
          adequacy decision or standard contractual clauses, together with any supplementary
          protections needed.
        </p>
      </LegalSection>

      <LegalSection title="9. Children and changes to this notice">
        <p>
          EstateIQ is not directed to children and is not intended for anyone who cannot legally
          enter the Terms &amp; Conditions. We may update this notice as EstateIQ or legal
          requirements change. The effective date above shows the latest version; material changes
          will be communicated where required.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

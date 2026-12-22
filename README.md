# EstateIQ

EstateIQ is a rental-property investment analysis application for new and experienced real estate investors. It turns a property's purchase price, financing, rent, and operating costs into clear investment metrics, saved analyses, comparisons, portfolio reporting, and AI-written insights.

**Live application:** [getsaasstarter.com](https://getsaasstarter.com)

The product is designed to help users evaluate assumptions and compare opportunities. It does not inspect properties, predict markets, guarantee returns, or replace professional financial, legal, or tax advice.

## What the application does

### Property analysis

Users enter the details that drive a rental-property investment:

- Purchase price, down payment, interest rate, and loan term
- Monthly rent and vacancy rate
- Property tax, insurance, maintenance, management fees, and HOA costs
- Closing costs

The analyzer immediately calculates the mortgage payment, operating expenses, net operating income (NOI), cash flow, cap rate, cash-on-cash return, first-year ROI, and break-even occupancy. Charts show expenses, loan amortization, and multi-year projections.

Properties can be saved, edited, and marked as either **evaluating** or **owned**, so prospective purchases stay separate from the user's actual portfolio.

### Dashboard and saved properties

The dashboard summarizes saved properties and their investment metrics. Users can return to an analysis, change its assumptions, or remove properties they no longer need.

### AI investment reports

Pro and Premium users can generate and reopen a plain-language report for a saved property. Reports include:

- A buy, borderline, or pass assessment with reasoning
- Financial risks and potential red flags
- Explanations of cash flow, cap rate, ROI, and cash-on-cash return
- A 10-year projection based on the saved inputs

A report stores a snapshot of the inputs used to write it. Figures shown beside the report are recalculated from that snapshot, so the report remains consistent with its original analysis even if the property is edited later.

Reports require a purchase price and rent. Costs left at zero are called out rather than silently treated as complete information.

### Comparisons and scenario analysis

Users can compare properties side by side and test changes to rent, purchase price, interest rate, vacancy, expenses, and down payment. Optimistic, conservative, and stress-test presets provide starting points.

Running a scenario never changes the original property. A scenario can instead be saved as a separate property.

### Portfolio analytics

Premium users can track owned properties and view combined value, debt, equity, cash invested, rent, operating expenses, debt service, NOI, cash flow, cap rate, and cash-on-cash return.

### AI property assistant

Premium includes a property-aware AI assistant. Each property has one continuing private conversation that is restored when the user signs back in. The assistant receives the user's inputs and tested financial metrics, not other customers' information.

### PDF reports

Premium users can download an investment report as a PDF. Downloads are prepared before the visitor activates the download action so they also work on mobile devices.

### Accounts and billing

EstateIQ supports email/password accounts, Google sign-in, and Sign in with Lovable. Account settings provide profile management, subscription checkout, plan changes, and access to the customer billing portal.

Public Terms, Privacy, and Refund Policy pages are included. Account confirmation and password-reset emails use EstateIQ branding and the project's managed email delivery.

## Subscription plans

Prices are in USD and billed monthly.

| Capability | Free — $0 | Pro — $19 | Premium — $39 |
| --- | ---: | ---: | ---: |
| Core property calculator and financial metrics | Included | Included | Included |
| Saved properties | 1 | Unlimited | Unlimited |
| Expanded property analyses | — | Included | Included |
| AI investment reports | — | Included | Included |
| Property comparisons | — | Included | Included |
| Scenario analysis | — | Included | Included |
| Portfolio analytics | — | — | Included |
| Property-aware AI assistant | — | — | Included |
| PDF report exports | — | — | Included |
| Adjustable 10-year growth modeling | — | — | Included |

Plan limits are enforced by server code, not only by locked controls in the interface. A cancelled paid plan remains available until the end of the period already paid for and then returns to Free.

## How the financial analysis works

All displayed financial figures come from pure, tested functions in `src/lib/finance.ts`. AI writes explanations; it does not calculate or invent the figures.

Important definitions include:

- **Loan amount:** purchase price minus down payment
- **Effective gross income:** annual rent minus vacancy loss
- **NOI:** effective gross income minus tax, insurance, maintenance, management, and HOA expenses
- **Annual cash flow:** NOI minus annual mortgage payments
- **Cap rate:** NOI divided by purchase price
- **Cash-on-cash return:** annual cash flow divided by down payment plus closing costs
- **First-year ROI:** annual cash flow plus first-year loan principal paid, divided by total cash invested
- **Break-even occupancy:** occupancy needed to cover fixed operating costs and debt service after vacancy and management effects

Standard reports use a flat 10-year projection: rent, costs, and property value remain as entered. Premium's advanced model allows separate compound annual assumptions for rent, operating-cost, and property-value growth. Year 1 uses the entered values and growth begins in year 2; these are user assumptions, not forecasts.

Computed metrics are not stored in the database. The database stores user-entered inputs, and the application recalculates results from them to avoid stale figures.

## Privacy and security

- Lovable Cloud provides authentication and the application database.
- Database row-level security restricts profiles, properties, reports, conversations, subscriptions, and roles to their authorized users.
- Authenticated server functions validate requests with Zod and enforce property ownership and plan limits on the server.
- AI prompts use only the relevant user's property inputs and derived metrics.
- AI-generated dollar amounts and percentages are checked against the approved figures from the financial calculator.
- The subscriptions table is written only by the signed payment webhook, not by browser requests.
- Payment test/live mode is selected by the server environment, never by a value supplied by the browser.
- Complimentary owner access is represented by a protected role and does not grant access to customer data.
- Private credentials remain server-side and are never exposed through `VITE_*` browser variables.

## Technology

| Area | Technology |
| --- | --- |
| UI | React 19, TypeScript, Tailwind CSS 4, Radix UI/shadcn components |
| Application framework | TanStack Start, TanStack Router, TanStack Query |
| Charts | Recharts |
| Backend | Lovable Cloud database, authentication, and server-side integrations |
| Server runtime | TanStack server functions and file-based server routes, deployed to Cloudflare Workers |
| AI | Lovable AI Gateway through `@lovable.dev/ai-gateway` |
| Payments | Paddle through Lovable Payments |
| PDF generation | `pdf-lib` |
| Email | Lovable managed email and React Email templates |
| Validation | Zod |
| Tests | Vitest, Testing Library, and jsdom |
| Package manager | Bun |

## Project structure

```text
src/
├── components/          Reusable UI, plan gates, reports, and downloads
├── hooks/               Browser-side application hooks
├── integrations/        Lovable Cloud client and authentication middleware
├── lib/
│   ├── finance.ts       Pure financial calculations and projections
│   ├── plans.ts         Plan prices, limits, and subscription access rules
│   ├── *.functions.ts   Authenticated server functions used by the UI
│   ├── *.server.ts      Server-only payment, AI, and billing logic
│   └── email-templates/ Branded account email templates
├── routes/
│   ├── _authenticated/  Dashboard, analyzer, reports, portfolio, and settings
│   ├── api/             Authenticated AI endpoint and signed payment webhook
│   └── lovable/email/   Managed account-email rendering and webhook routes
├── styles.css           Navy, white, and emerald design tokens
└── test/                Financial, plan, security, PDF, and routing tests
drizzle/migrations/       Database schema and row-level security migrations
```

## Local development

### Prerequisites

- [Bun](https://bun.sh/) for installing dependencies and running scripts
- Access to the project's Lovable Cloud configuration

### Start the app

```sh
git clone <this-repository-url>
cd <repository-name>
bun install
bun run dev
```

The development server uses the port configured by the project. In the Lovable workspace it runs at `http://localhost:8080`.

The repository's environment files contain project-specific public configuration. When working in Lovable, Cloud, payment, AI, and email configuration is managed by the platform. Do not add private keys to browser environment variables or commit secrets to the repository.

Public configuration variables used by the application include:

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for browser access to Lovable Cloud
- `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for server-side Cloud access
- `VITE_PAYMENTS_CLIENT_TOKEN` for the payment checkout client

## Available commands

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start the development server |
| `bun run build` | Create a production build |
| `bun run preview` | Preview the production build locally |
| `bun run test` | Run the automated test suite once |
| `bun run test:watch` | Run tests in watch mode |
| `bun run lint` | Check the codebase with ESLint |
| `bun run format` | Format files with Prettier |

The tests cover financial calculations, amortization and projections, scenario adjustments, portfolio totals, subscription rules, owner-access restrictions, password policy, AI-quoted figure validation, PDF generation, and application routing.

## Payments and deployment

Lovable Payments manages the Paddle products and prices for Pro and Premium. The preview uses test payments and the published application uses live payments; users cannot select the payment environment from the browser.

Publish application changes through Lovable. Database migrations and Cloud configuration are applied separately from Git synchronization, so a GitHub push alone does not migrate the production database or deploy backend integration changes.

## Continue building with Lovable

This project was built with [Lovable](https://lovable.dev) and can be edited in its [Lovable project workspace](https://lovable.dev/projects/00217681-4b51-42df-8acd-85eafc4ece2e).

When GitHub sync is connected, Lovable creates a new private repository and keeps the selected branch in two-way sync. Changes committed to that branch can flow back into Lovable, while Lovable changes are committed to the repository.

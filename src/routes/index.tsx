import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  Check,
  FolderHeart,
  GitCompareArrows,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { LegalLinks } from "@/components/legal-page";
import { Logo } from "@/components/logo";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { calculateMetrics, DEFAULT_INPUTS } from "@/lib/finance";
import { money, percent } from "@/lib/format";
import { cn } from "@/lib/utils";

const title = "EstateIQ — Know if a rental property is worth buying";
const description =
  "Enter a property's numbers and see cash flow, cap rate, cash-on-cash return and break-even occupancy instantly. Built for new and experienced real estate investors.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: Calculator,
    title: "Investment calculator",
    body: "Enter price, loan, rent and expenses. Mortgage, NOI, cap rate, cash-on-cash and ROI update as you type.",
    soon: false,
  },
  {
    icon: BarChart3,
    title: "Clear charts",
    body: "See where every dollar of rent goes and how your loan balance falls over time.",
    soon: false,
  },
  {
    icon: FolderHeart,
    title: "Saved properties",
    body: "Keep every property you analyze, and mark the ones you own apart from the ones you're still weighing.",
    soon: false,
  },
  {
    icon: Sparkles,
    title: "AI investment reports",
    body: "Plain-language strengths, weaknesses and risks, based only on the numbers you entered.",
    soon: false,
  },
  {
    icon: GitCompareArrows,
    title: "Side-by-side comparison",
    body: "Line up several properties and spot the stronger deal at a glance.",
    soon: false,
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    body: "Your properties are visible only to you. Nobody else can see your numbers.",
    soon: false,
  },
];

const steps = [
  {
    n: "01",
    title: "Enter the numbers",
    body: "Purchase price, down payment, loan terms, expected rent and running costs.",
  },
  {
    n: "02",
    title: "Read the results",
    body: "Monthly cash flow, cap rate, cash-on-cash return and break-even occupancy, instantly.",
  },
  {
    n: "03",
    title: "Save and track",
    body: "Keep the property on your dashboard and adjust your assumptions any time.",
  },
];

const plans = [
  {
    name: "Free",
    price: 0,
    blurb: "Everything you need to run the numbers.",
    items: [
      "Limited property analyses",
      "Basic investment calculator",
      "Basic financial metrics",
      "1 saved property",
    ],
    available: true,
    featured: false,
  },
  {
    name: "Pro",
    price: 19,
    blurb: "For investors actively comparing deals.",
    items: [
      "Expanded property analyses",
      "Unlimited saved properties",
      "AI investment reports",
      "Property comparisons",
      "Scenario analysis",
    ],
    available: true,
    featured: true,
  },
  {
    name: "Premium",
    price: 39,
    blurb: "For growing portfolios.",
    items: [
      "Everything in Pro",
      "Advanced AI investment assistant",
      "Portfolio analytics",
      "Exportable investment reports",
      "Advanced financial modeling",
    ],
    available: true,
    featured: false,
  },
];

function Landing() {
  const sample = calculateMetrics(DEFAULT_INPUTS);
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-40 h-[520px] bg-[radial-gradient(60%_60%_at_70%_40%,var(--emerald-soft),transparent)]"
          />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-16 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pt-24">
            <div className="animate-rise">
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <span className="size-1.5 rounded-full bg-emerald" />
                Rental property analysis, simplified
              </p>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl">
                Know if a rental is worth buying <span className="text-emerald">before</span> you
                make an offer.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                EstateIQ turns a property's price, loan and rent into the numbers that matter: cash
                flow, cap rate, cash-on-cash return and more. No spreadsheets required.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button
                  asChild
                  size="lg"
                  className="bg-emerald text-emerald-foreground hover:bg-emerald/90"
                >
                  <Link to="/auth" search={{ mode: "signup" }}>
                    Analyze a property free <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#how">See how it works</a>
                </Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">Free to start. No card needed.</p>
            </div>

            <div className="animate-rise rounded-2xl bg-navy p-6 text-navy-foreground shadow-lift [animation-delay:120ms] sm:p-8">
              <div className="flex items-center justify-between text-sm">
                <span className="text-navy-foreground/70">Example analysis</span>
                <span className="rounded-full bg-emerald/15 px-2.5 py-0.5 text-xs font-medium text-emerald">
                  {money(DEFAULT_INPUTS.purchasePrice)} purchase
                </span>
              </div>
              <p className="mt-6 text-sm text-navy-foreground/70">Monthly cash flow</p>
              <p className="tabular font-display text-5xl font-semibold">
                {money(sample.monthlyCashFlow)}
              </p>
              <div className="mt-8 grid grid-cols-2 gap-3">
                {[
                  ["Cap rate", percent(sample.capRate)],
                  ["Cash-on-cash", percent(sample.cashOnCash)],
                  ["Mortgage / mo", money(sample.monthlyMortgage)],
                  ["Break-even occupancy", percent(sample.breakEvenOccupancy, 1)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-navy-foreground/6 p-4">
                    <p className="text-xs text-navy-foreground/65">{label}</p>
                    <p className="tabular mt-1 text-xl font-semibold">{value}</p>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs text-navy-foreground/55">
                Sample figures: {money(DEFAULT_INPUTS.downPayment)} down,{" "}
                {DEFAULT_INPUTS.interestRate}% over {DEFAULT_INPUTS.loanTermYears} years,{" "}
                {money(DEFAULT_INPUTS.monthlyRent)} monthly rent.
              </p>
            </div>
          </div>
        </section>

        <section id="features" className="scroll-mt-20 border-t border-border bg-card py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="max-w-2xl text-3xl font-semibold sm:text-4xl">
              Everything you need to judge a deal.
            </h2>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div
                  key={f.title}
                  className="rounded-xl border border-border bg-background p-6 transition-shadow hover:shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-lg bg-emerald-soft text-accent-foreground">
                      <f.icon className="size-5" />
                    </span>
                    {f.soon && (
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                        Coming soon
                      </span>
                    )}
                  </div>
                  <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-3xl font-semibold sm:text-4xl">
              From listing to answer in three steps.
            </h2>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {steps.map((s) => (
                <div key={s.n} className="border-t-2 border-navy pt-5">
                  <p className="font-display text-sm font-semibold text-emerald">{s.n}</p>
                  <h3 className="mt-2 text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-20 border-t border-border bg-card py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-3xl font-semibold sm:text-4xl">Simple pricing.</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Start free. Upgrade from your account settings whenever you need more, and cancel any
              time.
            </p>
            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {plans.map((p) => (
                <div
                  key={p.name}
                  className={cn(
                    "flex flex-col rounded-2xl border p-7",
                    p.featured
                      ? "border-navy bg-navy text-navy-foreground shadow-lift"
                      : "border-border bg-background",
                  )}
                >
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <p
                    className={cn(
                      "mt-1 text-sm",
                      p.featured ? "text-navy-foreground/70" : "text-muted-foreground",
                    )}
                  >
                    {p.blurb}
                  </p>
                  <p className="mt-6 flex items-baseline gap-1">
                    <span className="tabular font-display text-4xl font-semibold">${p.price}</span>
                    <span
                      className={cn(
                        "text-sm",
                        p.featured ? "text-navy-foreground/70" : "text-muted-foreground",
                      )}
                    >
                      /month
                    </span>
                  </p>
                  <ul className="mt-6 flex-1 space-y-3 text-sm">
                    {p.items.map((item) => (
                      <li key={item} className="flex gap-2.5">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  {p.available ? (
                    <Button
                      asChild
                      className="mt-8 bg-emerald text-emerald-foreground hover:bg-emerald/90"
                    >
                      {p.price === 0 ? (
                        <Link to="/auth" search={{ mode: "signup" }}>
                          Get started free
                        </Link>
                      ) : (
                        <Link to="/settings">Choose {p.name}</Link>
                      )}
                    </Button>
                  ) : (
                    <Button
                      disabled
                      variant={p.featured ? "secondary" : "outline"}
                      className="mt-8"
                    >
                      Coming soon
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <Logo className="text-foreground" />
          <p className="max-w-xl">
            EstateIQ provides estimates based on the figures you enter. It is not financial advice
            and does not guarantee investment returns.
          </p>
        </div>
        <div className="mx-auto mt-6 max-w-6xl border-t border-border px-5 pt-6 text-sm text-muted-foreground">
          <LegalLinks />
        </div>
      </footer>
    </div>
  );
}

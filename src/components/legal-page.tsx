import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={`flex flex-wrap gap-x-5 gap-y-2 ${className}`}>
      <Link to="/terms" className="transition-colors hover:text-foreground">
        Terms &amp; Conditions
      </Link>
      <Link to="/refunds" className="transition-colors hover:text-foreground">
        Refund Policy
      </Link>
      <Link to="/privacy" className="transition-colors hover:text-foreground">
        Privacy Notice
      </Link>
    </nav>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="font-display text-xl font-semibold text-foreground">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-foreground/80">{children}</div>
    </section>
  );
}

export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-18 max-w-4xl items-center justify-between px-5">
          <Link to="/" aria-label="EstateIQ home">
            <Logo className="text-foreground" />
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft /> Back to EstateIQ
            </Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-5 py-12 sm:py-16">
        <p className="text-xs font-medium uppercase tracking-widest text-emerald">EstateIQ legal</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">{intro}</p>
        <p className="mt-4 text-xs text-muted-foreground">Effective December 16, 2026</p>
        <article className="mt-10 border-t border-border pt-2">{children}</article>
      </main>
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-4xl flex-col gap-4 px-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Seller: Gurfateh Sandhu</p>
          <LegalLinks />
        </div>
      </footer>
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { Building2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function EmptyProperties({ title, text }: { title: string; text: string }) {
  return (
    <div className="mt-10 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-xl bg-emerald-soft text-accent-foreground">
        <Building2 className="size-6" />
      </span>
      <h2 className="mt-5 text-xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/analyzer">Analyze a property</Link>
      </Button>
    </div>
  );
}

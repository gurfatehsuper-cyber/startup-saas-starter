import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function PageError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="rounded-xl border border-border bg-card p-8 text-center">
      <h1 className="text-lg font-semibold">This page didn't load</h1>
      <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end. Please try again.</p>
      <Button
        className="mt-5"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

export function PageNotFound() {
  return (
    <div className="rounded-xl border border-border bg-card p-8 text-center">
      <h1 className="text-lg font-semibold">Property not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">It may have been deleted.</p>
      <Button asChild className="mt-5">
        <Link to="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageError, PageNotFound } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfile } from "@/lib/profile.functions";
import { profileQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Account Settings — EstateIQ" },
      { name: "description", content: "Manage your EstateIQ profile." },
      { property: "og:title", content: "Account Settings — EstateIQ" },
      { property: "og:description", content: "Manage your EstateIQ profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: SettingsPage,
});

function SettingsPage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const update = useServerFn(updateProfile);
  const [displayName, setDisplayName] = useState(profile.displayName);

  const mutation = useMutation({
    mutationFn: () => update({ data: { displayName } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile saved");
    },
    onError: () => toast.error("Could not save your profile"),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    mutation.mutate();
  }

  return (
    <div className="animate-rise max-w-xl">
      <h1 className="text-3xl font-semibold">Account Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">Manage your profile.</p>

      <form onSubmit={onSubmit} className="mt-8 grid gap-4 rounded-xl border border-border bg-card p-6 shadow-card">
        <h2 className="text-sm font-semibold">Profile</h2>
        <div className="grid gap-1.5">
          <Label htmlFor="display-name">Name</Label>
          <Input id="display-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={profile.email} readOnly disabled />
        </div>
        <div>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>

      <section className="mt-5 rounded-xl border border-border bg-card p-6 shadow-card">
        <h2 className="text-sm font-semibold">Plan</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You're on the <span className="font-medium text-foreground">Free</span> plan. Paid plans are coming soon.
        </p>
      </section>
    </div>
  );
}

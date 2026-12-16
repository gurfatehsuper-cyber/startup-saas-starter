import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/use-session";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { isStrongPassword, passwordRequirements, PASSWORD_MIN_LENGTH } from "@/lib/password-policy";

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" } =>
    s["mode"] === "signup" ? { mode: "signup" } : {},
  head: () => ({
    meta: [
      { title: "Sign in — EstateIQ" },
      { name: "description", content: "Sign in or create your free EstateIQ account to analyze rental properties." },
      { property: "og:title", content: "Sign in — EstateIQ" },
      { property: "og:description", content: "Sign in or create your free EstateIQ account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="!size-[18px]">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useSession();
  const [mode, setMode] = useState<Mode>(search.mode === "signup" ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (user) void navigate({ to: "/dashboard", replace: true });
  }, [user, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === "signup" && !isStrongPassword(password)) {
      toast.error("Please meet all password requirements before creating your account.");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/dashboard", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth`, data: { display_name: name.trim() } },
        });
        if (error) throw error;
        if (data.session) await navigate({ to: "/dashboard", replace: true });
        else setNotice(`We sent a confirmation link to ${email}. Open it to finish creating your account.`);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice(`If an account exists for ${email}, a password reset link is on its way.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function oauth(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      toast.error("Sign-in didn't complete. Please try again.");
      return;
    }
    if (result.redirected) return;
    await navigate({ to: "/dashboard", replace: true });
  }

  const heading =
    mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-navy p-12 text-navy-foreground lg:flex">
        <Link to="/"><Logo /></Link>
        <div>
          <p className="font-display text-3xl font-semibold leading-snug">
            Run the numbers on any rental property in minutes.
          </p>
          <p className="mt-4 max-w-md text-navy-foreground/70">
            Cash flow, cap rate, cash-on-cash return and break-even occupancy, calculated the moment you type.
          </p>
        </div>
        <p className="text-xs text-navy-foreground/50">Estimates only. Not financial advice.</p>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <Link to="/" className="lg:hidden"><Logo /></Link>
          <h1 className="mt-8 text-2xl font-semibold lg:mt-0">{heading}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "forgot" ? "Enter your email and we'll send you a reset link." : "Free to start. No card needed."}
          </p>

          {mode !== "forgot" && (
            <>
              <div className="mt-6 grid gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void oauth("google")}
                  className="h-10 gap-2.5 border-[#747775] bg-[#FFFFFF] px-3 text-[#1F1F1F] hover:bg-[#F2F2F2] hover:text-[#1F1F1F]"
                >
                  <GoogleLogo />
                  Continue with Google
                </Button>
                <Button type="button" variant="outline" onClick={() => void oauth("lovable")} className="h-10 gap-2.5 px-3">
                  <LovableMark className="!size-[18px]" />
                  Continue with Lovable
                </Button>
              </div>
              <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or with email
                <span className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <form onSubmit={onSubmit} className={mode === "forgot" ? "mt-6 grid gap-4" : "grid gap-4"}>
            {mode === "signup" && (
              <div className="grid gap-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            {mode !== "forgot" && (
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {mode === "signin" && (
                    <button type="button" onClick={() => { setMode("forgot"); setNotice(null); }} className="text-xs text-muted-foreground underline-offset-4 hover:underline">
                      Forgot password?
                    </button>
                  )}
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={mode === "signup" ? PASSWORD_MIN_LENGTH : 8}
                  aria-describedby={mode === "signup" ? "password-requirements" : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                />
                {mode === "signup" && (
                  <div id="password-requirements" className="mt-1 text-xs">
                    <p className="font-medium text-foreground">Your password must include:</p>
                    <ul className="mt-2 grid gap-1.5" aria-label="Password requirements">
                      {passwordRequirements(password).map((requirement) => (
                        <li key={requirement.label} className={requirement.met ? "text-emerald" : "text-muted-foreground"}>
                          <span aria-hidden="true" className="mr-2">{requirement.met ? "✓" : "○"}</span>
                          <span className="sr-only">{requirement.met ? "Met: " : "Not met: "}</span>
                          {requirement.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            <Button type="submit" disabled={busy || (mode === "signup" && !isStrongPassword(password))} className="h-10">
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
            </Button>
          </form>

          {notice && (
            <p role="status" className="mt-4 rounded-lg bg-emerald-soft p-3 text-sm text-accent-foreground">{notice}</p>
          )}

          <p className="mt-6 text-sm text-muted-foreground">
            {mode === "signin" ? "New to EstateIQ? " : mode === "signup" ? "Already have an account? " : "Remembered it? "}
            <button
              type="button"
              className="font-medium text-foreground underline-offset-4 hover:underline"
              onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setNotice(null); }}
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" } => (s["mode"] === "signup" ? { mode: "signup" } : {}),
  head: () => ({
    meta: [
      { title: "Sign in — SmartLock" },
      { name: "description", content: "Sign in to your SmartLock access control account." },
      { property: "og:title", content: "Sign in — SmartLock" },
      { property: "og:description", content: "Sign in to your SmartLock access control account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  fullName: z.string().optional(),
});

function LoginPage() {
  const { mode } = Route.useSearch();
  const [signup, setSignup] = useState(mode === "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; fullName?: string }>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const { session, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && session) navigate({ to: "/app" });
  }, [session, loading, navigate]);

  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    const r = schema.safeParse({ email, password, fullName });
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message])) as typeof errors);
      return;
    }
    if (signup && fullName.trim().length < 2) {
      setErrors({ fullName: "Enter your full name" });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
    if (signup) {
      const { error } = await supabase.auth.signUp({
        email: r.data.email,
        password,
        options: { emailRedirectTo: window.location.origin + "/login", data: { full_name: fullName.trim() } },
      });
      setBusy(false);
      if (error) { toast.error(error.message); return; }
      setSent(true);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: r.data.email, password });
      setBusy(false);
      if (error) { toast.error(error.message === "Invalid login credentials" ? "Incorrect email or password." : error.message); return; }
      navigate({ to: "/app" });
    }
    } catch {
      toast.error("Couldn't connect. Please try again.");
    } finally { setBusy(false); }
  }

  async function google() {
    try {
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/login" });
    if (res.error) toast.error("Google sign-in failed. Please try again.");
    } catch { toast.error("Google sign-in failed. Please try again."); }
  }

  if (sent)
    return (
      <AuthShell title="Check your email" subtitle={`We sent a confirmation link to ${email}.`}>
        <p className="text-sm text-muted-foreground">After confirming, sign in. A property administrator must approve your account before you can access a property.</p>
        <Button className="mt-6 w-full" variant="outline" onClick={() => { setSent(false); setSignup(false); }}>Back to sign in</Button>
      </AuthShell>
    );

  return (
    <AuthShell title={signup ? "Create your account" : "Welcome back"} subtitle={signup ? "Residents are approved by their property administrator." : "Sign in to SmartLock"}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {signup && (
          <div className="space-y-1.5">
            <Label htmlFor="fn">Full name</Label>
            <Input id="fn" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
            {errors.fullName && <p className="text-xs text-destructive">{errors.fullName}</p>}
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="em">Email</Label>
          <Input id="em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="pw">Password</Label>
            {!signup && <Link to="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>}
          </div>
          <Input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={signup ? "new-password" : "current-password"} />
          {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {signup ? "Create account" : "Sign in"}
        </Button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><div className="h-px flex-1 bg-border" />or<div className="h-px flex-1 bg-border" /></div>
      <Button variant="outline" className="w-full" onClick={google}>Continue with Google</Button>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {signup ? "Already have an account?" : "New to SmartLock?"}{" "}
        <button className="font-medium text-primary hover:underline" onClick={() => setSignup(!signup)}>{signup ? "Sign in" : "Create an account"}</button>
      </p>
    </AuthShell>
  );
}

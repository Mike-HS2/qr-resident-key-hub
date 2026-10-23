import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Clock, ShieldCheck, Ban } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { errMsg } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";

export function SetupGate() {
  const { ctx, refresh, user } = useAuth();
  const [busy, setBusy] = useState(false);
  const { data: needsSetup, isLoading } = useQuery({
    queryKey: ["needs-setup"],
    queryFn: async () => (await supabase.rpc("system_needs_setup")).data ?? false,
  });
  const blocked = ctx?.account_status === "suspended" || ctx?.account_status === "deactivated";

  async function claim() {
    setBusy(true);
    const { error } = await supabase.rpc("claim_initial_super_admin");
    setBusy(false);
    if (error) { toast.error(errMsg(error)); return; }
    toast.success("You are now the system administrator");
    await refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-8">
        <Logo />
        {isLoading ? null : blocked ? (
          <>
            <Ban className="mt-8 h-10 w-10 text-destructive" />
            <h1 className="mt-3 font-display text-xl font-semibold">Account {ctx?.account_status}</h1>
            <p className="mt-2 text-sm text-muted-foreground">Your access has been disabled by an administrator. Contact your property office for help.</p>
          </>
        ) : needsSetup ? (
          <>
            <ShieldCheck className="mt-8 h-10 w-10 text-primary" />
            <h1 className="mt-3 font-display text-xl font-semibold">Initial system setup</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              No system administrator exists yet. As the first signed-in account ({user?.email}), you can claim the Super Administrator role. This can only happen once — afterwards, all access is granted by administrators.
            </p>
            <Button className="mt-6" onClick={claim} disabled={busy}>Claim Super Administrator</Button>
          </>
        ) : (
          <>
            <Clock className="mt-8 h-10 w-10 text-warning" />
            <h1 className="mt-3 font-display text-xl font-semibold">Awaiting approval</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your account ({user?.email}) has been created, but no property has granted you access yet. Ask your property administrator to invite or approve you, then refresh.
            </p>
            <Button className="mt-6" variant="outline" onClick={() => refresh()}>Refresh</Button>
          </>
        )}
        <Button variant="ghost" className="mt-2 ml-2" onClick={() => supabase.auth.signOut()}>Sign out</Button>
      </div>
    </div>
  );
}

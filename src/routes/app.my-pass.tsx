import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Maximize2, Printer, ShieldAlert, QrCode, X, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { credentialStatus, errMsg, fmtDate } from "@/lib/format";
import { PageHeader, StatusBadge, EmptyState, Loading, Card } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/app/my-pass")({ component: MyPass });

function MyPass() {
  const { user, activeProperty } = useAuth();
  const qc = useQueryClient();
  const { data: creds, isLoading } = useQuery({
    queryKey: ["my-creds", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("access_credentials").select("*").eq("user_id", user!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const { data: unit } = useQuery({
    queryKey: ["my-unit", user?.id],
    queryFn: async () => (await supabase.from("resident_assignments").select("units!resident_assignments_unit_id_fkey(unit_number)").eq("user_id", user!.id).eq("status", "active")).data,
  });
  const current = creds?.find((c) => c.status === "active" && (!activeProperty || c.property_id === activeProperty.id));
  const [token, setToken] = useState<{ token: string; expires_at: string } | null>(null);
  const [tokErr, setTokErr] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [secs, setSecs] = useState(0);

  const refreshToken = useCallback(async () => {
    if (!current) return;
    const { data, error } = await supabase.rpc("issue_scan_token", { _cred: current.id });
    if (error) { setTokErr(errMsg(error)); setToken(null); return; }
    setTokErr(null);
    setToken(data as { token: string; expires_at: string });
  }, [current]);

  useEffect(() => {
    if (!current || credentialStatus(current) !== "active") return;
    refreshToken();
    const t = setInterval(refreshToken, 60000);
    return () => clearInterval(t);
  }, [current, refreshToken]);

  useEffect(() => {
    const t = setInterval(() => setSecs(token ? Math.max(0, Math.round((new Date(token.expires_at).getTime() - Date.now()) / 1000)) : 0), 1000);
    return () => clearInterval(t);
  }, [token]);

  async function reportLost() {
    if (!current) return;
    const { error } = await supabase.rpc("report_credential_lost", { _cred: current.id });
    if (error) return void toast.error(errMsg(error));
    toast.success("Pass deactivated. Your administrator has been notified.");
    setToken(null);
    qc.invalidateQueries({ queryKey: ["my-creds"] });
  }

  if (isLoading) return <Loading />;
  const units = (unit ?? []).map((u) => (u as { units: { unit_number: string } | null }).units?.unit_number).filter(Boolean).join(", ");

  return (
    <div>
      <PageHeader title="My Access Pass" description="Show this code to the guard or scanner at the entrance." />
      {!current ? (
        <EmptyState icon={QrCode} title="No active access pass" text="Your property administrator hasn't issued you a pass yet, or it was revoked. Contact your property office." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
          <div className="rounded-2xl border bg-card p-6 text-center print:border-0">
            <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{activeProperty?.name}</div>
            <div className="mt-1 font-display text-lg font-semibold">{user?.user_metadata?.["full_name"] || user?.email}</div>
            {units && <div className="text-sm text-muted-foreground">Unit {units}</div>}
            <div className="mx-auto mt-5 flex aspect-square w-full max-w-[280px] items-center justify-center rounded-xl border bg-card p-4">
              {token ? <QRCodeSVG value={token.token} size={248} level="M" className="h-full w-full" /> : tokErr ? <p className="text-sm text-destructive">{tokErr}</p> : <Loading label="Generating code…" />}
            </div>
            {token && <p className="mt-3 text-xs text-muted-foreground">Code refreshes automatically · valid for {secs}s</p>}
            <div className="no-print mt-5 flex justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setFull(true)} disabled={!token}><Maximize2 className="mr-1 h-4 w-4" />Full screen</Button>
              <Button variant="outline" size="sm" onClick={refreshToken}><RefreshCw className="mr-1 h-4 w-4" />Refresh</Button>
              <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" />Print</Button>
            </div>
            <p className="mt-3 hidden text-xs print:block">Printed codes expire within 2 minutes — use for short-term display only.</p>
          </div>
          <div className="no-print space-y-4">
            <Card title="Credential">
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <dt className="text-muted-foreground">Status</dt><dd><StatusBadge status={credentialStatus(current)} /></dd>
                <dt className="text-muted-foreground">Valid from</dt><dd>{fmtDate(current.valid_from, activeProperty?.timezone)}</dd>
                <dt className="text-muted-foreground">Expires</dt><dd>{fmtDate(current.expires_at, activeProperty?.timezone)}</dd>
              </dl>
            </Card>
            <Card title="Lost your phone or think your pass was shared?">
              <p className="mb-3 text-sm text-muted-foreground">Reporting it deactivates the pass immediately. Your administrator can issue a new one.</p>
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="destructive" size="sm"><ShieldAlert className="mr-1 h-4 w-4" />Report lost</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader><AlertDialogTitle>Deactivate your pass?</AlertDialogTitle><AlertDialogDescription>You won't be able to enter with a QR code until a new pass is issued.</AlertDialogDescription></AlertDialogHeader>
                  <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={reportLost}>Deactivate</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </Card>
          </div>
        </div>
      )}
      {full && token && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-card p-6">
          <Button variant="ghost" size="icon" className="absolute right-4 top-4" onClick={() => setFull(false)} aria-label="Close"><X className="h-6 w-6" /></Button>
          <QRCodeSVG value={token.token} size={340} level="M" className="h-auto w-full max-w-[min(90vw,70vh)]" />
          <p className="mt-4 text-sm text-muted-foreground">Valid for {secs}s · refreshes automatically</p>
        </div>
      )}
    </div>
  );
}

import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Ban, CheckCircle2, UserX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAccessPoints, useUnits } from "@/lib/queries";
import { credentialStatus, errMsg, fmtDate, visitorPassStatus } from "@/lib/format";
import { PageHeader, RequireRole, NeedProperty, Loading, StatusBadge, Card, EmptyState } from "@/components/app/ui";
import { EventTable, EVENT_SELECT, type EventRow } from "@/components/app/EventTable";
import { Button } from "@/components/ui/button";
import { SendPassDialog } from "@/components/app/SendPassDialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/app/residents/$id")({
  head: () => pageHead("Resident Details", "Manage a resident credential and entrance permissions."),
  component: () => <RequireRole roles={["super_admin", "property_admin"]}><NeedProperty><Detail /></NeedProperty></RequireRole>,
});

function Confirm({ trigger, title, text, onConfirm }: { trigger: React.ReactNode; title: string; text: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>{title}</AlertDialogTitle><AlertDialogDescription>{text}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={onConfirm}>Confirm</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Detail() {
  const { id } = Route.useParams();
  const { activeProperty } = useAuth();
  const pid = activeProperty!.id;
  const tz = activeProperty!.timezone;
  const qc = useQueryClient();
  const { data: units } = useUnits(pid);
  const { data: aps } = useAccessPoints(pid);
  const { data, isLoading } = useQuery({
    queryKey: ["resident", id, pid],
    queryFn: async () => {
      const [p, a, c, r, v, e] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase.from("resident_assignments").select("id,status,start_at,units!resident_assignments_unit_id_fkey(unit_number)").eq("user_id", id).eq("property_id", pid).order("start_at", { ascending: false }),
        supabase.from("access_credentials").select("*").eq("user_id", id).eq("property_id", pid).order("created_at", { ascending: false }),
        supabase.from("resident_access_points").select("access_point_id").eq("user_id", id).eq("property_id", pid),
        supabase.from("visitor_passes").select("id,visitor_name,status,valid_from,expires_at").eq("created_by", id).eq("property_id", pid).order("created_at", { ascending: false }).limit(20),
        supabase.from("access_events").select(EVENT_SELECT).eq("subject_user_id", id).eq("property_id", pid).order("created_at", { ascending: false }).limit(20),
      ]);
      return { profile: p.data, assigns: a.data ?? [], creds: c.data ?? [], perms: new Set((r.data ?? []).map((x) => x.access_point_id)), passes: v.data ?? [], events: (e.data ?? []) as unknown as EventRow[] };
    },
  });
  const inv = () => qc.invalidateQueries({ queryKey: ["resident", id, pid] });
  const defaultExp = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
  const [exp, setExp] = useState(defaultExp);
  const [unit, setUnit] = useState("");

  if (isLoading) return <Loading />;
  if (!data?.profile) return <EmptyState icon={UserX} title="Resident not found" text="This resident doesn't exist or you don't have access." action={<Button asChild variant="outline"><Link to="/app/residents">Back to residents</Link></Button>} />;
  const p = data.profile;

  async function run(fn: () => PromiseLike<{ error: unknown }>, ok: string) {
    const { error } = await fn();
    if (error) return void toast.error(errMsg(error));
    toast.success(ok);
    inv();
  }

  return (
    <div>
      <Link to="/app/residents" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Residents</Link>
      <PageHeader title={p.full_name || p.email} description={`${p.email}${p.phone ? " · " + p.phone : ""} · ${p.resident_code}`}
        actions={
          <>
            <StatusBadge status={p.account_status} />
            <SendPassDialog userId={id} propertyId={pid} name={p.full_name || p.email} onDone={inv} />
            {p.account_status === "active" ? (
              <Confirm trigger={<Button variant="outline" size="sm"><Ban className="mr-1 h-4 w-4" />Suspend</Button>} title="Suspend this resident?" text="Their active passes are revoked and they lose access immediately."
                onConfirm={() => run(() => supabase.rpc("admin_set_account_status", { _user: id, _status: "suspended" }), "Resident suspended")} />
            ) : (
              <Button variant="outline" size="sm" onClick={() => run(() => supabase.rpc("admin_set_account_status", { _user: id, _status: "active" }), "Resident reactivated")}><CheckCircle2 className="mr-1 h-4 w-4" />Reactivate</Button>
            )}
            {p.account_status !== "deactivated" && (
              <Confirm trigger={<Button variant="destructive" size="sm">Deactivate</Button>} title="Deactivate this resident?" text="Use this when someone moves out. Their passes are revoked."
                onConfirm={() => run(() => supabase.rpc("admin_set_account_status", { _user: id, _status: "deactivated" }), "Resident deactivated")} />
            )}
          </>
        } />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Access credentials">
          <div className="mb-4 flex flex-wrap items-end gap-2">
            <div><label className="text-xs text-muted-foreground">Expires on</label><Input type="date" value={exp} onChange={(e) => setExp(e.target.value)} /></div>
            <Button onClick={() => run(() => supabase.rpc("issue_resident_credential", { _user: id, _property: pid, _expires_at: new Date(exp + "T23:59:59").toISOString() }), "Pass issued — previous pass revoked")}>
              <KeyRound className="mr-1 h-4 w-4" />{data.creds.some((c) => c.status === "active") ? "Reissue pass" : "Issue pass"}
            </Button>
          </div>
          {!data.creds.length ? <p className="text-sm text-muted-foreground">No credentials issued yet.</p> : (
            <ul className="divide-y">
              {data.creds.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <div><StatusBadge status={credentialStatus(c)} /> <span className="ml-2 text-muted-foreground">expires {fmtDate(c.expires_at, tz, false)}</span>{c.revoked_reason && <span className="ml-2 text-xs text-muted-foreground">({c.revoked_reason.replace(/_/g, " ")})</span>}</div>
                  {c.status === "active" && (
                    <Confirm trigger={<Button variant="ghost" size="sm" className="text-destructive">Revoke</Button>} title="Revoke this pass?" text="The resident's QR code stops working immediately."
                      onConfirm={() => run(() => supabase.rpc("revoke_credential", { _cred: c.id, _reason: "revoked_by_admin" }), "Pass revoked")} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Unit assignment">
          <div className="mb-3 flex gap-2">
            <Select value={unit} onValueChange={setUnit}><SelectTrigger className="w-48"><SelectValue placeholder="Choose unit" /></SelectTrigger>
              <SelectContent>{units?.map((u) => <SelectItem key={u.id} value={u.id}>{u.unit_number}</SelectItem>)}</SelectContent></Select>
            <Button variant="outline" disabled={!unit} onClick={() => run(() => supabase.from("resident_assignments").insert({ user_id: id, unit_id: unit, property_id: pid }), "Unit assigned")}>Assign</Button>
          </div>
          <ul className="divide-y text-sm">
            {data.assigns.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-2">
                <span>Unit {(a as { units: { unit_number: string } | null }).units?.unit_number} <StatusBadge status={a.status} /></span>
                {a.status === "active" && <Button variant="ghost" size="sm" onClick={() => run(() => supabase.from("resident_assignments").update({ status: "ended", end_at: new Date().toISOString() }).eq("id", a.id), "Assignment ended")}>End</Button>}
              </li>
            ))}
            {!data.assigns.length && <li className="py-2 text-muted-foreground">Not assigned to a unit.</li>}
          </ul>
        </Card>
        <Card title="Entrance permissions">
          <p className="mb-3 text-xs text-muted-foreground">With none selected, the resident may use every entrance that accepts residents. Select entrances to restrict access.</p>
          <div className="space-y-2">
            {aps?.map((a) => (
              <label key={a.id} className="flex items-center gap-2 text-sm">
                <Checkbox checked={data.perms.has(a.id)} onCheckedChange={(v) => run(() => v
                  ? supabase.from("resident_access_points").insert({ user_id: id, access_point_id: a.id, property_id: pid })
                  : supabase.from("resident_access_points").delete().eq("user_id", id).eq("access_point_id", a.id), "Permissions updated")} />
                {a.name}
              </label>
            ))}
            {!aps?.length && <p className="text-sm text-muted-foreground">No entrances configured.</p>}
          </div>
        </Card>
        <Card title="Visitor passes created">
          {!data.passes.length ? <p className="text-sm text-muted-foreground">None.</p> : (
            <ul className="divide-y text-sm">
              {data.passes.map((v) => (
                <li key={v.id} className="flex justify-between py-2"><Link to="/app/visitors/$id" params={{ id: v.id }} className="text-primary hover:underline">{v.visitor_name}</Link><StatusBadge status={visitorPassStatus(v)} /></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <h2 className="mb-3 mt-8 font-display text-lg font-semibold">Access history</h2>
      {data.events.length ? <EventTable rows={data.events} tz={tz} /> : <p className="text-sm text-muted-foreground">No access events yet.</p>}
    </div>
  );
}

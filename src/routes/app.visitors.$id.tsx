import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, QrCode, Ticket } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isAdminRole } from "@/lib/auth";
import { errMsg, fmtDate, visitorPassStatus } from "@/lib/format";
import { PageHeader, NeedProperty, Loading, StatusBadge, Card, EmptyState } from "@/components/app/ui";
import { EventTable, EVENT_SELECT, type EventRow } from "@/components/app/EventTable";
import { VisitorQr } from "@/components/app/VisitorQr";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/visitors/$id")({
  head: () => pageHead("Visitor Pass Details", "View a visitor pass and its entrance activity."), component: () => <NeedProperty><PassDetail /></NeedProperty> });

function PassDetail() {
  const { id } = Route.useParams();
  const { activeProperty, propertyRole, user } = useAuth();
  const tz = activeProperty?.timezone;
  const qc = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["visitor", id],
    queryFn: async () => {
      const [v, e] = await Promise.all([
        supabase.from("visitor_passes").select("*,access_points(name),creator:profiles!visitor_passes_created_by_fkey(full_name)").eq("id", id).maybeSingle(),
        supabase.from("access_events").select(EVENT_SELECT).eq("visitor_pass_id", id).order("created_at", { ascending: false }),
      ]);
      if (v.error) throw v.error;
      if (e.error) throw e.error;
      return { pass: v.data, events: (e.data ?? []) as unknown as EventRow[] };
    },
  });
  if (isLoading) return <Loading />;
  if (isError) return <EmptyState icon={Ticket} title="Couldn't load this pass" action={<Button onClick={() => refetch()}>Try again</Button>} />;
  const v = data?.pass;
  if (!v) return <EmptyState icon={Ticket} title="Pass not found" text="It doesn't exist or you don't have access." />;
  const eff = visitorPassStatus(v);
  const admin = isAdminRole(propertyRole);
  const owner = v.created_by === user?.id;
  const live = ["pending", "scheduled", "active"].includes(eff);
  const inv = () => { qc.invalidateQueries({ queryKey: ["visitor", id] }); qc.invalidateQueries({ queryKey: ["visitors"] }); };

  async function act(p: PromiseLike<{ error: unknown }>, msg: string) {
    const { error } = await p;
    if (error) return void toast.error(errMsg(error));
    toast.success(msg); inv();
  }
  async function rotate() {
    const { data: d, error } = await supabase.rpc("rotate_visitor_pass_token", { _pass: id });
    if (error) return void toast.error(errMsg(error));
    setToken((d as { token: string }).token);
    toast.success("New code generated — the old code no longer works");
  }

  return (
    <div>
      <Link to="/app/visitors" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Visitors</Link>
      <PageHeader title={v.visitor_name} description={`Created by ${v.creator?.full_name ?? "—"}`}
        actions={
          <>
            <StatusBadge status={eff} />
            {admin && v.status === "pending" && (
              <>
                <Button size="sm" onClick={() => act(supabase.rpc("decide_visitor_pass", { _pass: id, _approve: true }), "Pass approved")}>Approve</Button>
                <Button size="sm" variant="outline" onClick={() => act(supabase.rpc("decide_visitor_pass", { _pass: id, _approve: false }), "Pass rejected")}>Reject</Button>
              </>
            )}
            {(admin || owner) && live && <Button size="sm" variant="destructive" onClick={() => act(supabase.rpc("revoke_visitor_pass", { _pass: id }), "Pass cancelled")}>{owner ? "Cancel pass" : "Revoke"}</Button>}
          </>
        } />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card title="Pass details">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <dt className="text-muted-foreground">Valid from</dt><dd>{fmtDate(v.valid_from, tz)}</dd>
            <dt className="text-muted-foreground">Valid until</dt><dd>{fmtDate(v.expires_at, tz)}</dd>
            <dt className="text-muted-foreground">Entrance</dt><dd>{v.access_points?.name ?? "Any visitor entrance"}</dd>
            <dt className="text-muted-foreground">Usage</dt><dd>{v.usage_policy === "single_use" ? "Single entry" : "Reusable"}</dd>
            {v.consumed_at && <><dt className="text-muted-foreground">Used at</dt><dd>{fmtDate(v.consumed_at, tz)}</dd></>}
            {v.visitor_contact && <><dt className="text-muted-foreground">Contact</dt><dd>{v.visitor_contact}</dd></>}
          </dl>
        </Card>
        <div>
          {token && live ? <VisitorQr token={token} name={v.visitor_name} /> : (admin || owner) && live ? (
            <Card title="QR code">
              <p className="mb-3 text-sm text-muted-foreground">Codes are shown only once. Generate a new code to share again — the previous code stops working.</p>
              <Button variant="outline" onClick={rotate}><QrCode className="mr-1 h-4 w-4" />Generate new code</Button>
            </Card>
          ) : null}
        </div>
      </div>
      <h2 className="mb-3 mt-8 font-display text-lg font-semibold">Visit activity</h2>
      {data?.events.length ? <EventTable rows={data.events} tz={tz} /> : <p className="text-sm text-muted-foreground">No scans yet.</p>}
    </div>
  );
}

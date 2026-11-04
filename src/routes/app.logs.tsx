import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, ScrollText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isAdminRole, isStaffRole } from "@/lib/auth";
import { useAccessPoints } from "@/lib/queries";
import { downloadCsv } from "@/lib/queries";
import { reasonLabel } from "@/lib/format";
import { PageHeader, EmptyState, Loading } from "@/components/app/ui";
import { EventTable, EVENT_SELECT, type EventRow } from "@/components/app/EventTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/app/logs")({
  head: () => pageHead("Access Logs", "Review recorded resident and visitor access decisions."), component: Logs });
const PAGE = 25;

function Logs() {
  const { activeProperty, propertyRole, user } = useAuth();
  const staff = isStaffRole(propertyRole);
  const { data: aps } = useAccessPoints(activeProperty?.id);
  const [q, setQ] = useState("");
  const [decision, setDecision] = useState("all");
  const [ap, setAp] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["logs", activeProperty?.id, q, decision, ap, from, to, page, staff],
    queryFn: async () => {
      let qb = supabase.from("access_events").select(EVENT_SELECT, { count: "exact" }).order("created_at", { ascending: false });
      if (activeProperty) qb = qb.eq("property_id", activeProperty.id);
      if (!staff) qb = qb.eq("subject_user_id", user!.id);
      if (decision !== "all") qb = qb.eq("decision", decision);
      if (ap !== "all") qb = qb.eq("access_point_id", ap);
      if (q.trim()) qb = qb.ilike("subject_label", `%${q.trim()}%`);
      if (from) qb = qb.gte("created_at", new Date(from).toISOString());
      if (to) qb = qb.lt("created_at", new Date(new Date(to).getTime() + 864e5).toISOString());
      const { data, count, error } = await qb.range(page * PAGE, page * PAGE + PAGE - 1);
      if (error) throw error;
      return { rows: data as unknown as EventRow[], count: count ?? 0 };
    },
  });

  function exportCsv() {
    downloadCsv("access-log.csv", (data?.rows ?? []).map((r) => ({
      time: r.created_at, decision: r.decision, reason: reasonLabel(r.reason_code), person: r.subject_label,
      entrance: r.access_points?.name ?? "", method: r.method, lock: r.hardware_status, reference: r.verification_reference,
    })));
  }

  return (
    <div>
      <PageHeader title={staff ? "Access Logs" : "My Access History"} description="Records are append-only and cannot be edited."
        actions={isAdminRole(propertyRole) && <Button variant="outline" onClick={exportCsv} disabled={!data?.rows.length}><Download className="mr-1 h-4 w-4" />Export CSV</Button>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <Input placeholder="Search person…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
        <Select value={decision} onValueChange={(v) => { setDecision(v); setPage(0); }}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All decisions</SelectItem><SelectItem value="granted">Granted</SelectItem><SelectItem value="denied">Denied</SelectItem></SelectContent>
        </Select>
        <Select value={ap} onValueChange={(v) => { setAp(v); setPage(0); }}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All entrances</SelectItem>{aps?.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
        </Select>
        <Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(0); }} aria-label="From date" />
        <Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(0); }} aria-label="To date" />
      </div>
      {isLoading ? <Loading /> : !data?.rows.length ? (
        <EmptyState icon={ScrollText} title="No access events" text="Events appear here as soon as codes are scanned." />
      ) : (
        <>
          <EventTable rows={data.rows} tz={activeProperty?.timezone} />
          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>{data.count} events</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={(page + 1) * PAGE >= data.count} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

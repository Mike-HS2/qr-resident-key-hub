import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { PageHeader, RequireRole, NeedProperty, EmptyState, Loading, StatusBadge } from "@/components/app/ui";
import { InviteDialog } from "@/components/app/InviteDialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/app/residents/")({
  head: () => pageHead("Residents", "Manage residents and their property assignments."),
  component: () => <RequireRole roles={["super_admin", "property_admin"]}><NeedProperty><Residents /></NeedProperty></RequireRole>,
});
const PAGE = 20;

function Residents() {
  const { activeProperty } = useAuth();
  const pid = activeProperty!.id;
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({
    queryKey: ["residents", pid],
    queryFn: async () => {
      const [m, a] = await Promise.all([
        supabase.from("property_memberships").select("status,user_id,profiles(id,full_name,email,phone,resident_code,account_status,created_at)").eq("property_id", pid).eq("membership_role", "resident"),
        supabase.from("resident_assignments").select("user_id,units!resident_assignments_unit_id_fkey(unit_number)").eq("property_id", pid).eq("status", "active"),
      ]);
      if (m.error) throw m.error;
      const units = new Map<string, string[]>();
      (a.data ?? []).forEach((r) => { const u = (r as { units: { unit_number: string } | null }).units?.unit_number; if (u) units.set(r.user_id, [...(units.get(r.user_id) ?? []), u]); });
      return (m.data ?? []).filter((r) => r.profiles).map((r) => ({ ...r.profiles!, membership: r.status, units: (units.get(r.user_id) ?? []).join(", ") }));
    },
  });
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data ?? []).filter((r) => (status === "all" || r.account_status === status) && (!s || [r.full_name, r.email, r.resident_code, r.units].some((v) => v?.toLowerCase().includes(s))));
  }, [data, q, status]);

  return (
    <div>
      <PageHeader title="Residents" description={`${data?.length ?? 0} residents at ${activeProperty!.name}`} actions={<InviteDialog defaultRole="resident" label="Invite resident" />} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input placeholder="Search name, email, resident ID or unit…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} className="max-w-sm" />
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(0); }}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="suspended">Suspended</SelectItem><SelectItem value="deactivated">Deactivated</SelectItem></SelectContent>
        </Select>
      </div>
      {isLoading ? <Loading /> : !filtered.length ? (
        <EmptyState icon={Users} title={data?.length ? "No matches" : "No residents yet"} text={data?.length ? "Try a different search." : "Invite your first resident. Add units under Properties & Units first so you can assign them."} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <Table>
              <TableHeader><TableRow><TableHead>Resident</TableHead><TableHead>Resident ID</TableHead><TableHead>Unit</TableHead><TableHead>Status</TableHead><TableHead className="hidden md:table-cell">Added</TableHead></TableRow></TableHeader>
              <TableBody>
                {filtered.slice(page * PAGE, page * PAGE + PAGE).map((r) => (
                  <TableRow key={r.id}>
                    <TableCell><Link to="/app/residents/$id" params={{ id: r.id }} className="font-medium text-primary hover:underline">{r.full_name || r.email}</Link><div className="text-xs text-muted-foreground">{r.email}</div></TableCell>
                    <TableCell className="font-mono text-xs">{r.resident_code}</TableCell>
                    <TableCell>{r.units || "—"}</TableCell>
                    <TableCell><StatusBadge status={r.account_status} /></TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">{fmtDate(r.created_at, activeProperty!.timezone, false)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={(page + 1) * PAGE >= filtered.length} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </>
      )}
    </div>
  );
}

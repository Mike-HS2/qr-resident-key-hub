import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Ticket } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isStaffRole } from "@/lib/auth";
import { fmtDate, visitorPassStatus } from "@/lib/format";
import { PageHeader, NeedProperty, EmptyState, Loading, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/app/visitors/")({
  head: () => pageHead("Visitors and Passes", "Manage visitor passes and their access windows."), component: () => <NeedProperty><Visitors /></NeedProperty> });

function Visitors() {
  const { activeProperty, propertyRole, user } = useAuth();
  const staff = isStaffRole(propertyRole);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const { data, isLoading } = useQuery({
    queryKey: ["visitors", activeProperty?.id, staff],
    queryFn: async () => {
      let qb = supabase.from("visitor_passes").select("id,visitor_name,status,usage_policy,valid_from,expires_at,created_by,access_points(name),creator:profiles!visitor_passes_created_by_fkey(full_name)").eq("property_id", activeProperty!.id).order("created_at", { ascending: false }).limit(500);
      if (!staff) qb = qb.eq("created_by", user!.id);
      const { data, error } = await qb;
      if (error) throw error;
      return data;
    },
  });
  const rows = useMemo(() => (data ?? []).map((v) => ({ ...v, eff: visitorPassStatus(v) })).filter((v) => (status === "all" || v.eff === status) && (!q.trim() || v.visitor_name.toLowerCase().includes(q.trim().toLowerCase()))), [data, q, status]);
  const canCreate = propertyRole !== "security_guard";
  return (
    <div>
      <PageHeader title="Visitors & Passes" description={staff ? "All visitor passes for this property." : "Passes you've created for your guests."}
        actions={canCreate && <Button asChild><Link to="/app/visitors/new"><Plus className="mr-1 h-4 w-4" />New visitor pass</Link></Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input placeholder="Search visitor…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Select value={status} onValueChange={setStatus}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>{["all", "pending", "scheduled", "active", "used", "expired", "revoked", "denied"].map((s) => <SelectItem key={s} value={s} className="capitalize">{s === "all" ? "All statuses" : s}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {isLoading ? <Loading /> : !rows.length ? (
        <EmptyState icon={Ticket} title="No visitor passes" text="Create a time-limited pass and share the QR code with your guest." />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Visitor</TableHead><TableHead>Window</TableHead><TableHead className="hidden md:table-cell">Entrance</TableHead>{staff && <TableHead className="hidden md:table-cell">Created by</TableHead>}<TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((v) => (
                <TableRow key={v.id}>
                  <TableCell><Link to="/app/visitors/$id" params={{ id: v.id }} className="font-medium text-primary hover:underline">{v.visitor_name}</Link><div className="text-xs text-muted-foreground">{v.usage_policy === "single_use" ? "Single use" : "Reusable"}</div></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{fmtDate(v.valid_from, activeProperty!.timezone)} →<br />{fmtDate(v.expires_at, activeProperty!.timezone)}</TableCell>
                  <TableCell className="hidden md:table-cell">{v.access_points?.name ?? "Any"}</TableCell>
                  {staff && <TableCell className="hidden md:table-cell">{v.creator?.full_name ?? "—"}</TableCell>}
                  <TableCell><StatusBadge status={v.eff} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

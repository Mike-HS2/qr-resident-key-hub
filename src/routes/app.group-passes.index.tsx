import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, UsersRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isAdminRole } from "@/lib/auth";
import { useAccessPoints } from "@/lib/queries";
import { errMsg, fmtDate, groupPassStatus } from "@/lib/format";
import { PageHeader, NeedProperty, EmptyState, Loading, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/app/group-passes/")({
  head: () => pageHead("Group Passes", "Group entry passes managed by a responsible representative."),
  component: () => <NeedProperty><GroupPasses /></NeedProperty>,
});

export const GP_SELECT = "id,representative_name,max_people,valid_from,expires_at,revoked_at,resident_user_id,access_point_id,resident:profiles!group_passes_resident_user_id_fkey(full_name,email),units(unit_number),access_points(name),group_pass_members(id,full_name,is_representative,entered_at)";

function GroupPasses() {
  const { activeProperty, propertyRole } = useAuth();
  const pid = activeProperty!.id;
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["group_passes", pid],
    queryFn: async () => {
      const { data, error } = await supabase.from("group_passes").select(GP_SELECT).eq("property_id", pid).order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      return data;
    },
  });
  return (
    <div>
      <PageHeader title="Group Passes" description="One responsible person brings a group in; security checks in each member at the entrance."
        actions={isAdminRole(propertyRole) && <NewGroupPass pid={pid} />} />
      {isLoading ? <Loading /> : isError ? <EmptyState icon={UsersRound} title="Couldn't load group passes" action={<Button variant="outline" onClick={() => refetch()}>Try again</Button>} />
      : !data?.length ? <EmptyState icon={UsersRound} title="No group passes yet" text="Administrators can create a group pass for a resident's guests." />
      : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Representative</TableHead><TableHead>Resident</TableHead><TableHead>People</TableHead><TableHead className="hidden md:table-cell">Valid</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map((g) => {
                const entered = g.group_pass_members.filter((m) => m.entered_at).length;
                return (
                  <TableRow key={g.id}>
                    <TableCell><Link to="/app/group-passes/$id" params={{ id: g.id }} search={{ ap: undefined }} className="font-medium text-primary hover:underline">{g.representative_name}</Link></TableCell>
                    <TableCell>{g.resident?.full_name || g.resident?.email}{g.units?.unit_number && <span className="text-muted-foreground"> · Unit {g.units.unit_number}</span>}</TableCell>
                    <TableCell>{entered}/{g.max_people} entered</TableCell>
                    <TableCell className="hidden text-sm md:table-cell">{fmtDate(g.valid_from, activeProperty!.timezone)} → {fmtDate(g.expires_at, activeProperty!.timezone)}</TableCell>
                    <TableCell><StatusBadge status={groupPassStatus(g, entered)} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function localInput(d: Date) { return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }

function NewGroupPass({ pid }: { pid: string }) {
  const navigate = useNavigate();
  const { data: aps } = useAccessPoints(pid);
  const { data: residents } = useQuery({
    queryKey: ["resident_options", pid],
    queryFn: async () => {
      const { data, error } = await supabase.from("property_memberships").select("user_id,profiles(full_name,email)").eq("property_id", pid).eq("membership_role", "resident").eq("status", "active");
      if (error) throw error;
      return data;
    },
  });
  const [open, setOpen] = useState(false);
  const [resident, setResident] = useState("");
  const [rep, setRep] = useState("");
  const [members, setMembers] = useState("");
  const [max, setMax] = useState(5);
  const [ap, setAp] = useState("any");
  const [from, setFrom] = useState(localInput(new Date()));
  const [to, setTo] = useState(localInput(new Date(Date.now() + 864e5)));
  const [saving, setSaving] = useState(false);
  const names = members.split("\n").map((n) => n.trim()).filter(Boolean);

  async function submit() {
    setSaving(true);
    try {
      const { data, error } = await supabase.rpc("create_group_pass", {
        _property: pid, _resident: resident, _representative: rep, _members: names, _max_people: max,
        _access_point: ap === "any" ? null : ap, _valid_from: new Date(from).toISOString(), _expires_at: new Date(to).toISOString(),
      } as never);
      if (error) throw error;
      const r = data as unknown as { id: string; token: string };
      sessionStorage.setItem(`gp-token-${r.id}`, r.token);
      toast.success("Group pass created");
      setOpen(false);
      void navigate({ to: "/app/group-passes/$id", params: { id: r.id }, search: { ap: undefined } });
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-1 h-4 w-4" />New group pass</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>New group pass</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Resident (host)</Label>
            <Select value={resident} onValueChange={setResident}><SelectTrigger><SelectValue placeholder="Choose resident" /></SelectTrigger>
              <SelectContent>{residents?.map((r) => <SelectItem key={r.user_id} value={r.user_id}>{r.profiles?.full_name || r.profiles?.email}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Responsible person (full name)</Label><Input value={rep} onChange={(e) => setRep(e.target.value)} placeholder="e.g. Maria Santos" /></div>
          <div><Label>Other members, one per line</Label><Textarea rows={4} value={members} onChange={(e) => setMembers(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>People allowed to enter</Label><Input type="number" min={1} max={200} value={max} onChange={(e) => setMax(Number(e.target.value))} /></div>
            <div><Label>Entrance</Label>
              <Select value={ap} onValueChange={setAp}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="any">Any entrance</SelectItem>{aps?.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Valid from</Label><Input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
            <div><Label>Valid until</Label><Input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          </div>
          {names.length + 1 > max && <p className="text-sm text-destructive">You listed {names.length + 1} people (including the responsible person) but only allow {max}.</p>}
        </div>
        <DialogFooter><Button disabled={saving || !resident || rep.trim().length < 2 || names.length + 1 > max} onClick={submit}>{saving ? "Creating…" : "Create pass"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

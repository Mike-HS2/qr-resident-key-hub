import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, Plus, Trash2, DoorOpen, Home } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAccessPoints, useUnits, useProperty } from "@/lib/queries";
import { errMsg } from "@/lib/format";
import { PageHeader, RequireRole, EmptyState, StatusBadge, Card } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/app/properties")({
  head: () => pageHead("Properties and Units", "Manage SmartLock properties, units, and entrances."),
  component: () => <RequireRole roles={["super_admin", "property_admin"]}><Properties /></RequireRole>,
});

const TZS = typeof Intl !== "undefined" && "supportedValuesOf" in Intl ? (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone") : ["UTC"];

function NewProperty() {
  const { refresh, setActivePropertyId } = useAuth();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [tz, setTz] = useState(typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC");
  async function save() {
    if (name.trim().length < 2) return void toast.error("Enter a property name");
    if (!TZS.includes(tz) && tz !== "UTC") return void toast.error("Unknown time zone");
    const { data, error } = await supabase.from("properties").insert({ name: name.trim(), address: address.trim(), timezone: tz }).select("id").single();
    if (error) return void toast.error(errMsg(error));
    toast.success("Property created");
    await refresh();
    setActivePropertyId(data.id);
    setOpen(false); setName(""); setAddress("");
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-1 h-4 w-4" />New property</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>New property</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Address</Label><Input value={address} onChange={(e) => setAddress(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Time zone</Label><Input list="tzs" value={tz} onChange={(e) => setTz(e.target.value)} /><datalist id="tzs">{TZS.map((t) => <option key={t} value={t} />)}</datalist></div>
        </div>
        <DialogFooter><Button onClick={save}>Create property</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Properties() {
  const { activeProperty, propertyRole } = useAuth();
  const isSuper = propertyRole === "super_admin";
  return (
    <div>
      <PageHeader title="Properties & Units" description={activeProperty ? `Managing ${activeProperty.name}` : ""} actions={isSuper && <NewProperty />} />
      {!activeProperty ? (
        <EmptyState icon={Building2} title="No properties yet" text={isSuper ? "Create your first property, then add units and entrances." : "You haven't been assigned to a property."} action={isSuper && <NewProperty />} />
      ) : (
        <Tabs defaultValue="units">
          <TabsList><TabsTrigger value="units">Units</TabsTrigger><TabsTrigger value="aps">Entrances</TabsTrigger><TabsTrigger value="info">Details</TabsTrigger></TabsList>
          <TabsContent value="units"><Units pid={activeProperty.id} /></TabsContent>
          <TabsContent value="aps"><AccessPoints pid={activeProperty.id} /></TabsContent>
          <TabsContent value="info"><Details pid={activeProperty.id} /></TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function Units({ pid }: { pid: string }) {
  const { data } = useUnits(pid);
  const qc = useQueryClient();
  const [num, setNum] = useState("");
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!num.trim()) return;
    const { error } = await supabase.from("units").insert({ property_id: pid, unit_number: num.trim() });
    if (error) return void toast.error(error.code === "23505" ? "That unit already exists" : errMsg(error));
    setNum(""); qc.invalidateQueries({ queryKey: ["units", pid] });
  }
  async function del(id: string) {
    const { error } = await supabase.from("units").delete().eq("id", id);
    if (error) return void toast.error(errMsg(error));
    qc.invalidateQueries({ queryKey: ["units", pid] });
  }
  return (
    <Card>
      <form onSubmit={add} className="mb-4 flex gap-2"><Input placeholder="Unit number, e.g. 12B" value={num} onChange={(e) => setNum(e.target.value)} className="max-w-xs" /><Button type="submit"><Plus className="mr-1 h-4 w-4" />Add unit</Button></form>
      {!data?.length ? <EmptyState icon={Home} title="No units" text="Add units so residents can be assigned to them." /> : (
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {data.map((u) => (
            <div key={u.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <span className="font-medium">{u.unit_number}</span>
              <button onClick={() => del(u.id)} className="text-muted-foreground hover:text-destructive" aria-label={`Delete unit ${u.unit_number}`}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function AccessPoints({ pid }: { pid: string }) {
  const { data } = useAccessPoints(pid);
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [loc, setLoc] = useState("");
  const inv = () => qc.invalidateQueries({ queryKey: ["access_points", pid] });
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return void toast.error("Enter an entrance name");
    const { error } = await supabase.from("access_points").insert({ property_id: pid, name: name.trim(), location_description: loc.trim() });
    if (error) return void toast.error(errMsg(error));
    setName(""); setLoc(""); inv();
  }
  async function update(id: string, patch: { status?: string; allowed_credential_types?: string[] }) {
    const { error } = await supabase.from("access_points").update(patch).eq("id", id);
    if (error) return void toast.error(errMsg(error));
    inv();
  }
  return (
    <Card>
      <form onSubmit={add} className="mb-4 flex flex-wrap gap-2">
        <Input placeholder="Entrance name, e.g. Main Gate" value={name} onChange={(e) => setName(e.target.value)} className="max-w-xs" />
        <Input placeholder="Location (optional)" value={loc} onChange={(e) => setLoc(e.target.value)} className="max-w-xs" />
        <Button type="submit"><Plus className="mr-1 h-4 w-4" />Add entrance</Button>
      </form>
      {!data?.length ? <EmptyState icon={DoorOpen} title="No entrances" text="Add the gates and doors where codes are scanned." /> : (
        <Table>
          <TableHeader><TableRow><TableHead>Entrance</TableHead><TableHead>Residents</TableHead><TableHead>Visitors</TableHead><TableHead>Enabled</TableHead></TableRow></TableHeader>
          <TableBody>
            {data.map((a) => {
              const toggleType = (t: string, on: boolean) => update(a.id, { allowed_credential_types: on ? [...new Set([...a.allowed_credential_types, t])] : a.allowed_credential_types.filter((x) => x !== t) });
              return (
                <TableRow key={a.id}>
                  <TableCell><div className="font-medium">{a.name}</div><div className="text-xs text-muted-foreground">{a.location_description}</div></TableCell>
                  <TableCell><Checkbox checked={a.allowed_credential_types.includes("resident")} onCheckedChange={(v) => toggleType("resident", !!v)} aria-label="Allow residents" /></TableCell>
                  <TableCell><Checkbox checked={a.allowed_credential_types.includes("visitor")} onCheckedChange={(v) => toggleType("visitor", !!v)} aria-label="Allow visitors" /></TableCell>
                  <TableCell><Switch checked={a.status === "enabled"} onCheckedChange={(v) => update(a.id, { status: v ? "enabled" : "disabled" })} /></TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

function Details({ pid }: { pid: string }) {
  const { data } = useProperty(pid);
  if (!data) return null;
  return (
    <Card>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-muted-foreground">Property ID</dt><dd className="font-mono text-xs">{data.id}</dd></div>
        <div><dt className="text-muted-foreground">Status</dt><dd><StatusBadge status={data.status} /></dd></div>
        <div><dt className="text-muted-foreground">Address</dt><dd>{data.address || "—"}</dd></div>
        <div><dt className="text-muted-foreground">Time zone</dt><dd>{data.timezone}</dd></div>
      </dl>
      <p className="mt-4 text-xs text-muted-foreground">Edit the name, time zone and visitor policy under Settings.</p>
    </Card>
  );
}

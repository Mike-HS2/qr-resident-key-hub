import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Cpu, Plus, KeyRound, Copy, FlaskConical } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isAdminRole } from "@/lib/auth";
import { useAccessPoints } from "@/lib/queries";
import { errMsg, fmtDate } from "@/lib/format";
import { PageHeader, RequireRole, NeedProperty, EmptyState, Loading, StatusBadge, Card } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/app/devices")({
  head: () => pageHead("Doors and Devices", "Monitor SmartLock door controllers and device settings."),
  component: () => <RequireRole roles={["super_admin", "property_admin", "security_guard"]}><NeedProperty><Devices /></NeedProperty></RequireRole>,
});

function KeyReveal({ k, id, onClose }: { k: string; id: string; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Device credentials</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Copy the key now — it is stored only as a hash and can't be shown again. Configure your controller to call <code className="font-mono text-xs">POST /api/public/device</code> with headers <code className="font-mono text-xs">x-device-id</code> and <code className="font-mono text-xs">x-device-key</code>.</p>
        <div className="space-y-2 text-xs">
          <div><Label>Device ID</Label><div className="rounded border bg-muted p-2 font-mono break-all">{id}</div></div>
          <div><Label>Device key</Label><div className="rounded border bg-muted p-2 font-mono break-all">{k}</div></div>
        </div>
        <DialogFooter><Button onClick={() => { navigator.clipboard.writeText(k); toast.success("Key copied"); }}><Copy className="mr-1 h-4 w-4" />Copy key</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Devices() {
  const { activeProperty, propertyRole } = useAuth();
  const pid = activeProperty!.id;
  const admin = isAdminRole(propertyRole);
  const { data: aps } = useAccessPoints(pid);
  const qc = useQueryClient();
  const [reveal, setReveal] = useState<{ id: string; key: string } | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["devices", pid],
    queryFn: async () => {
      const [d, c] = await Promise.all([
        supabase.from("access_devices").select("*,access_points(name)").eq("property_id", pid).order("created_at"),
        supabase.from("unlock_commands").select("device_id,command_status,requested_at").order("requested_at", { ascending: false }).limit(200),
      ]);
      if (d.error) throw d.error;
      return { devices: d.data, cmds: c.data ?? [] };
    },
    refetchInterval: 30000,
  });
  const inv = () => qc.invalidateQueries({ queryKey: ["devices", pid] });
  async function patch(id: string, p: { enabled?: boolean; simulation_mode?: boolean }) {
    const { error } = await supabase.from("access_devices").update(p).eq("id", id);
    if (error) return void toast.error(errMsg(error));
    inv();
  }
  async function rotate(id: string) {
    const { data: r, error } = await supabase.rpc("rotate_device_key", { _device: id });
    if (error) return void toast.error(errMsg(error));
    setReveal({ id, key: (r as { device_key: string }).device_key });
  }
  const online = (d: { last_heartbeat_at: string | null; simulation_mode: boolean }) =>
    d.simulation_mode ? "simulated" : d.last_heartbeat_at && Date.now() - new Date(d.last_heartbeat_at).getTime() < 120000 ? "online" : d.last_heartbeat_at ? "offline" : "never connected";

  return (
    <div>
      <PageHeader title="Doors & Devices" description="Door controllers that receive unlock commands after a granted decision."
        actions={admin && <Register pid={pid} aps={aps ?? []} onDone={(r) => { inv(); setReveal(r); }} />} />
      <Card className="mb-6">
        <div className="flex gap-3 text-sm">
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <p className="text-muted-foreground"><span className="font-medium text-foreground">Simulation Mode</span> records a simulated unlock and does not operate any real lock. Turn it off only once a physical controller is connected and sending heartbeats. Without a device, scans still decide access but report “No lock connected”.</p>
        </div>
      </Card>
      {isLoading ? <Loading /> : !data?.devices.length ? (
        <EmptyState icon={Cpu} title="No devices registered" text="Register a door controller (or a simulated one for demonstrations) and link it to an entrance." />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Device</TableHead><TableHead>Entrance</TableHead><TableHead>Connectivity</TableHead><TableHead>Last heartbeat</TableHead><TableHead>Recent commands</TableHead>{admin && <><TableHead>Simulation</TableHead><TableHead>Enabled</TableHead><TableHead /></>}</TableRow></TableHeader>
            <TableBody>
              {data.devices.map((d) => {
                const cmds = data.cmds.filter((c) => c.device_id === d.id);
                const failed = cmds.filter((c) => c.command_status === "failed" || c.command_status === "timeout").length;
                return (
                  <TableRow key={d.id}>
                    <TableCell><div className="font-medium">{d.name}</div><div className="font-mono text-[11px] text-muted-foreground">{d.id.slice(0, 8)} · {d.device_type.replace(/_/g, " ")}{d.controller_identifier ? ` · ${d.controller_identifier}` : ""}</div></TableCell>
                    <TableCell>{d.access_points?.name ?? "Unassigned"}</TableCell>
                    <TableCell><StatusBadge status={online(d) === "online" ? "online" : online(d) === "simulated" ? "simulated" : "offline"} label={online(d)} /></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{fmtDate(d.last_heartbeat_at, activeProperty!.timezone)}</TableCell>
                    <TableCell className="text-xs">{cmds.length} total{failed ? <span className="ml-1 text-destructive">· {failed} failed</span> : null}</TableCell>
                    {admin && (
                      <>
                        <TableCell><Switch checked={d.simulation_mode} onCheckedChange={(v) => patch(d.id, { simulation_mode: v })} /></TableCell>
                        <TableCell><Switch checked={d.enabled} onCheckedChange={(v) => patch(d.id, { enabled: v })} /></TableCell>
                        <TableCell><Button size="sm" variant="ghost" onClick={() => rotate(d.id)}><KeyRound className="mr-1 h-4 w-4" />New key</Button></TableCell>
                      </>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {reveal && <KeyReveal k={reveal.key} id={reveal.id} onClose={() => setReveal(null)} />}
    </div>
  );
}

function Register({ pid, aps, onDone }: { pid: string; aps: { id: string; name: string }[]; onDone: (r: { id: string; key: string }) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [ap, setAp] = useState("");
  const [ctrl, setCtrl] = useState("");
  const [type, setType] = useState("door_controller");
  const [sim, setSim] = useState(true);
  async function save() {
    if (name.trim().length < 2) return void toast.error("Enter a device name");
    const { data, error } = await supabase.rpc("register_device", { _property: pid, _access_point: (ap || null) as string, _name: name, _type: type, _controller: ctrl, _simulation: sim });
    if (error) return void toast.error(errMsg(error));
    const r = data as { id: string; device_key: string };
    setOpen(false); setName(""); setCtrl("");
    onDone({ id: r.id, key: r.device_key });
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-1 h-4 w-4" />Register device</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Register device</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Main gate controller" /></div>
          <div className="space-y-1.5"><Label>Entrance</Label>
            <Select value={ap} onValueChange={setAp}><SelectTrigger><SelectValue placeholder="Choose entrance" /></SelectTrigger>
              <SelectContent>{aps.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="space-y-1.5"><Label>Type</Label>
            <Select value={type} onValueChange={setType}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="door_controller">Door controller</SelectItem><SelectItem value="gate_controller">Gate controller</SelectItem><SelectItem value="turnstile">Turnstile</SelectItem><SelectItem value="scanner">Scanner kiosk</SelectItem></SelectContent></Select>
          </div>
          <div className="space-y-1.5"><Label>Controller identifier (optional)</Label><Input value={ctrl} onChange={(e) => setCtrl(e.target.value)} placeholder="Serial or MAC" /></div>
          <label className="flex items-center gap-2 text-sm"><Switch checked={sim} onCheckedChange={setSim} />Simulation Mode (no physical lock)</label>
        </div>
        <DialogFooter><Button onClick={save}>Register</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

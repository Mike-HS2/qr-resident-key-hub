import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useProperty } from "@/lib/queries";
import { errMsg, fmtDate } from "@/lib/format";
import { PageHeader, RequireRole, NeedProperty, Card, Loading } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/app/settings")({
  head: () => pageHead("Settings", "Manage property access policies and system settings."),
  component: () => <RequireRole roles={["super_admin", "property_admin"]}><NeedProperty><Settings /></NeedProperty></RequireRole>,
});

function Settings() {
  const { propertyRole } = useAuth();
  return (
    <div>
      <PageHeader title="Settings" />
      <Tabs defaultValue="property">
        <TabsList><TabsTrigger value="property">Property</TabsTrigger><TabsTrigger value="audit">Audit log</TabsTrigger>{propertyRole === "super_admin" && <TabsTrigger value="system">System</TabsTrigger>}</TabsList>
        <TabsContent value="property"><PropertySettings /></TabsContent>
        <TabsContent value="audit"><Audit /></TabsContent>
        <TabsContent value="system"><System /></TabsContent>
      </Tabs>
    </div>
  );
}

function PropertySettings() {
  const { activeProperty, refresh } = useAuth();
  const { data } = useProperty(activeProperty!.id);
  const qc = useQueryClient();
  const [f, setF] = useState<null | { name: string; address: string; timezone: string; status: string; residents_can_create_passes: boolean; visitor_requires_approval: boolean; max_visitor_pass_hours: number }>(null);
  useEffect(() => { if (data) setF({ name: data.name, address: data.address, timezone: data.timezone, status: data.status, residents_can_create_passes: data.residents_can_create_passes, visitor_requires_approval: data.visitor_requires_approval, max_visitor_pass_hours: data.max_visitor_pass_hours }); }, [data]);
  if (!f) return <Loading />;
  async function save() {
    if (!f) return;
    if (f.name.trim().length < 2) return void toast.error("Name is too short");
    try { new Intl.DateTimeFormat("en", { timeZone: f.timezone }); } catch { return void toast.error("Unknown time zone"); }
    if (!(f.max_visitor_pass_hours >= 1 && f.max_visitor_pass_hours <= 720)) return void toast.error("Max pass length must be 1–720 hours");
    const { error } = await supabase.from("properties").update(f).eq("id", activeProperty!.id);
    if (error) return void toast.error(errMsg(error));
    toast.success("Settings saved");
    qc.invalidateQueries({ queryKey: ["property"] });
    refresh();
  }
  return (
    <Card>
      <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Property name</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="space-y-1.5"><Label>Time zone</Label><Input value={f.timezone} onChange={(e) => setF({ ...f, timezone: e.target.value })} /></div>
        <div className="space-y-1.5 sm:col-span-2"><Label>Address</Label><Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
        <div className="space-y-1.5"><Label>Max visitor pass length (hours)</Label><Input type="number" min={1} max={720} value={f.max_visitor_pass_hours} onChange={(e) => setF({ ...f, max_visitor_pass_hours: Number(e.target.value) })} /></div>
        <div className="space-y-3 sm:col-span-2">
          <label className="flex items-center gap-3 text-sm"><Switch checked={f.residents_can_create_passes} onCheckedChange={(v) => setF({ ...f, residents_can_create_passes: v })} />Residents may create visitor passes</label>
          <label className="flex items-center gap-3 text-sm"><Switch checked={f.visitor_requires_approval} onCheckedChange={(v) => setF({ ...f, visitor_requires_approval: v })} />Resident-created passes require administrator approval</label>
          <label className="flex items-center gap-3 text-sm"><Switch checked={f.status === "active"} onCheckedChange={(v) => setF({ ...f, status: v ? "active" : "inactive" })} />Property active</label>
        </div>
      </div>
      <Button className="mt-6" onClick={save}>Save changes</Button>
    </Card>
  );
}

function Audit() {
  const { activeProperty } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["audit", activeProperty?.id],
    queryFn: async () => (await supabase.from("audit_logs").select("*").eq("property_id", activeProperty!.id).order("created_at", { ascending: false }).limit(100)).data ?? [],
  });
  if (isLoading) return <Loading />;
  return (
    <Card title="Recent administrative changes">
      {!data?.length ? <p className="text-sm text-muted-foreground">No changes recorded yet.</p> : (
        <ul className="divide-y text-sm">{data.map((a) => <li key={a.id} className="flex justify-between gap-3 py-2"><span><span className="font-medium">{a.action.replace(/_/g, " ")}</span> <span className="text-muted-foreground">· {a.entity_type.replace(/_/g, " ")}</span></span><span className="whitespace-nowrap text-xs text-muted-foreground">{fmtDate(a.created_at, activeProperty!.timezone)}</span></li>)}</ul>
      )}
    </Card>
  );
}

function System() {
  const { properties } = useAuth();
  return (
    <Card title="System">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-muted-foreground">Properties</dt><dd>{properties.length}</dd></div>
        <div><dt className="text-muted-foreground">Email notifications</dt><dd>Not configured — notifications are in-app only</dd></div>
        <div><dt className="text-muted-foreground">Resident QR lifetime</dt><dd>120 seconds, refreshed every 60 seconds</dd></div>
        <div><dt className="text-muted-foreground">Verification rate limit</dt><dd>60 scans per minute per operator</dd></div>
      </dl>
    </Card>
  );
}

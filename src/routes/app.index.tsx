import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, CheckCircle2, XCircle, Users, KeyRound, Ticket, Cpu, Building2, QrCode, ArrowRight, Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isAdminRole } from "@/lib/auth";
import { fmtDate, credentialStatus } from "@/lib/format";
import { PageHeader, StatCard, EmptyState, Card, Loading, StatusBadge } from "@/components/app/ui";
import { EventTable, EVENT_SELECT, type EventRow } from "@/components/app/EventTable";
import { DailyChart, HourlyChart, SplitChart, fillDays, type Stats } from "@/components/app/Charts";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/app/")({
  head: () => pageHead("Overview", "SmartLock property access overview and recent activity."), component: Overview });

function Overview() {
  const { activeProperty, propertyRole } = useAuth();
  if (!activeProperty) {
    return (
      <div>
        <PageHeader title="Welcome to SmartLock" />
        <EmptyState icon={Building2} title="Create your first property" text="Start by adding a property, then its units and entrances. After that, invite residents and guards." action={propertyRole === "super_admin" && <Button asChild><Link to="/app/properties">Go to Properties</Link></Button>} />
      </div>
    );
  }
  if (propertyRole === "resident") return <ResidentHome />;
  return <StaffHome admin={isAdminRole(propertyRole)} />;
}

function StaffHome({ admin }: { admin: boolean }) {
  const { activeProperty } = useAuth();
  const pid = activeProperty!.id;
  const [days, setDays] = useState("7");
  const { data, isLoading } = useQuery({
    queryKey: ["overview", pid, days],
    queryFn: async () => {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const from = new Date(today.getTime() - (Number(days) - 1) * 864e5);
      const end = new Date(today.getTime() + 864e5).toISOString();
      const [t, range, res, creds, passes, devs, ev, notes, aps, units] = await Promise.all([
        supabase.rpc("access_stats", { _property: pid, _from: today.toISOString(), _to: end }),
        supabase.rpc("access_stats", { _property: pid, _from: from.toISOString(), _to: end }),
        supabase.from("property_memberships").select("id", { count: "exact", head: true }).eq("property_id", pid).eq("membership_role", "resident").eq("status", "active"),
        supabase.from("access_credentials").select("id", { count: "exact", head: true }).eq("property_id", pid).eq("status", "active").gt("expires_at", new Date().toISOString()),
        supabase.from("visitor_passes").select("id", { count: "exact", head: true }).eq("property_id", pid).in("status", ["scheduled", "pending"]).gt("expires_at", new Date().toISOString()),
        supabase.from("access_devices").select("simulation_mode,last_heartbeat_at,enabled").eq("property_id", pid),
        supabase.from("access_events").select(EVENT_SELECT).eq("property_id", pid).order("created_at", { ascending: false }).limit(8),
        supabase.from("notifications").select("id,title,message,created_at").eq("property_id", pid).in("notification_type", ["repeated_denials", "unlock_failed", "manual_override", "credential_lost"]).order("created_at", { ascending: false }).limit(5),
        supabase.from("access_points").select("id", { count: "exact", head: true }).eq("property_id", pid),
        supabase.from("units").select("id", { count: "exact", head: true }).eq("property_id", pid),
      ]);
      const d = devs.data ?? [];
      const real = d.filter((x) => !x.simulation_mode && x.enabled);
      const on = real.filter((x) => x.last_heartbeat_at && Date.now() - new Date(x.last_heartbeat_at).getTime() < 120000).length;
      return {
        today: t.data as unknown as Stats, range: range.data as unknown as Stats, from, residents: res.count ?? 0, creds: creds.count ?? 0, passes: passes.count ?? 0,
        devices: { total: d.length, real: real.length, online: on, sim: d.filter((x) => x.simulation_mode).length },
        events: (ev.data ?? []) as unknown as EventRow[], alerts: notes.data ?? [], aps: aps.count ?? 0, units: units.count ?? 0,
      };
    },
  });
  if (isLoading || !data) return <Loading />;
  const setupNeeded = admin && (data.aps === 0 || data.units === 0 || data.residents === 0);
  return (
    <div>
      <PageHeader title="Overview" description={activeProperty!.name}
        actions={<Select value={days} onValueChange={setDays}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="7">Last 7 days</SelectItem><SelectItem value="14">Last 14 days</SelectItem><SelectItem value="30">Last 30 days</SelectItem></SelectContent></Select>} />
      {setupNeeded && (
        <Card className="mb-6 border-primary/30 bg-accent/40" title="Finish setting up this property">
          <ol className="space-y-2 text-sm">
            <li className="flex items-center gap-2">{data.units ? <CheckCircle2 className="h-4 w-4 text-success" /> : <span className="h-4 w-4 rounded-full border" />}<Link to="/app/properties" className="hover:underline">Add units</Link></li>
            <li className="flex items-center gap-2">{data.aps ? <CheckCircle2 className="h-4 w-4 text-success" /> : <span className="h-4 w-4 rounded-full border" />}<Link to="/app/properties" className="hover:underline">Add entrances</Link></li>
            <li className="flex items-center gap-2">{data.residents ? <CheckCircle2 className="h-4 w-4 text-success" /> : <span className="h-4 w-4 rounded-full border" />}<Link to="/app/residents" className="hover:underline">Invite residents and issue passes</Link></li>
            <li className="flex items-center gap-2">{data.devices.total ? <CheckCircle2 className="h-4 w-4 text-success" /> : <span className="h-4 w-4 rounded-full border" />}<Link to="/app/devices" className="hover:underline">Register door devices (optional)</Link></li>
          </ol>
        </Card>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Registered residents" value={data.residents} icon={Users} />
        <StatCard label="Active credentials" value={data.creds} icon={KeyRound} />
        <StatCard label="Active visitor passes" value={data.passes} icon={Ticket} />
        <StatCard label="Devices" value={data.devices.real ? `${data.devices.online}/${data.devices.real} online` : data.devices.total} icon={Cpu} hint={data.devices.sim ? `${data.devices.sim} in simulation` : data.devices.total ? "" : "None registered"} />
        <StatCard label="Access attempts today" value={data.today.total} icon={Activity} />
        <StatCard label="Successful entries today" value={data.today.granted} icon={CheckCircle2} tone="success" />
        <StatCard label="Denied attempts today" value={data.today.denied} icon={XCircle} tone="danger" />
        <StatCard label="Manual overrides (period)" value={data.range.manual_overrides} icon={Bell} tone="warning" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Access activity" className="lg:col-span-2"><DailyChart data={fillDays(data.range.daily, data.from, Number(days))} /></Card>
        <Card title="Granted vs denied"><SplitChart granted={data.range.granted} denied={data.range.denied} /></Card>
        <Card title="Hourly traffic" className="lg:col-span-2"><HourlyChart data={data.range.hourly} /></Card>
        <Card title="Security alerts" actions={<Link to="/app/notifications" className="text-xs text-primary">View all</Link>}>
          {!data.alerts.length ? <p className="text-sm text-muted-foreground">No recent alerts.</p> : (
            <ul className="space-y-3 text-sm">{data.alerts.map((a) => <li key={a.id}><div className="font-medium">{a.title}</div><div className="text-xs text-muted-foreground">{a.message} · {fmtDate(a.created_at, activeProperty!.timezone)}</div></li>)}</ul>
          )}
        </Card>
      </div>
      <div className="mb-3 mt-8 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Recent access events</h2>
        <Link to="/app/logs" className="inline-flex items-center text-sm text-primary">All logs <ArrowRight className="ml-1 h-4 w-4" /></Link>
      </div>
      {data.events.length ? <EventTable rows={data.events} tz={activeProperty!.timezone} /> : <EmptyState icon={Activity} title="No scans yet" text="Open the QR Scanner to verify the first pass." action={<Button asChild variant="outline"><Link to="/app/scanner">Open scanner</Link></Button>} />}
    </div>
  );
}

function ResidentHome() {
  const { activeProperty, user } = useAuth();
  const { data } = useQuery({
    queryKey: ["res-home", user?.id, activeProperty?.id],
    queryFn: async () => {
      const [c, e] = await Promise.all([
        supabase.from("access_credentials").select("*").eq("user_id", user!.id).eq("property_id", activeProperty!.id).order("created_at", { ascending: false }).limit(1),
        supabase.from("access_events").select(EVENT_SELECT).eq("subject_user_id", user!.id).order("created_at", { ascending: false }).limit(8),
      ]);
      return { cred: c.data?.[0], events: (e.data ?? []) as unknown as EventRow[] };
    },
  });
  return (
    <div>
      <PageHeader title={`Hello${user?.user_metadata?.["full_name"] ? ", " + String(user.user_metadata["full_name"]).split(" ")[0] : ""}`} description={activeProperty!.name} />
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="My access pass">
          {data?.cred ? (
            <div className="space-y-2 text-sm"><StatusBadge status={credentialStatus(data.cred)} /><p className="text-muted-foreground">Expires {fmtDate(data.cred.expires_at, activeProperty!.timezone, false)}</p></div>
          ) : <p className="text-sm text-muted-foreground">No pass issued yet.</p>}
          <Button className="mt-4 w-full" asChild><Link to="/app/my-pass"><QrCode className="mr-1 h-4 w-4" />Show my QR</Link></Button>
        </Card>
        <Card title="Visitors">
          <p className="text-sm text-muted-foreground">Create a time-limited pass for a guest.</p>
          <Button className="mt-4 w-full" variant="outline" asChild><Link to="/app/visitors/new"><Ticket className="mr-1 h-4 w-4" />New visitor pass</Link></Button>
        </Card>
        <Card title="Need help?">
          <p className="text-sm text-muted-foreground">Lost your phone? Report your pass lost so nobody else can use it.</p>
          <Button className="mt-4 w-full" variant="outline" asChild><Link to="/app/help">Help & Support</Link></Button>
        </Card>
      </div>
      <h2 className="mb-3 mt-8 font-display text-lg font-semibold">My recent entries</h2>
      {data?.events.length ? <EventTable rows={data.events} tz={activeProperty!.timezone} /> : <p className="text-sm text-muted-foreground">No entries yet.</p>}
    </div>
  );
}


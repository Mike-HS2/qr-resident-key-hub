import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { downloadCsv } from "@/lib/queries";
import { reasonLabel, HARDWARE_LABELS } from "@/lib/format";
import { PageHeader, RequireRole, NeedProperty, Card, Loading, StatCard } from "@/components/app/ui";
import { DailyChart, SplitChart, HourlyChart, fillDays, type Stats } from "@/components/app/Charts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Activity, CheckCircle2, XCircle, Ticket } from "lucide-react";

export const Route = createFileRoute("/app/reports")({
  head: () => pageHead("Reports and Analytics", "Review property access analytics and export reports."),
  component: () => <RequireRole roles={["super_admin", "property_admin"]}><NeedProperty><Reports /></NeedProperty></RequireRole>,
});

const iso = (d: Date) => d.toISOString().slice(0, 10);

function Reports() {
  const { activeProperty } = useAuth();
  const pid = activeProperty!.id;
  const [from, setFrom] = useState(iso(new Date(Date.now() - 29 * 864e5)));
  const [to, setTo] = useState(iso(new Date()));
  const { data, isLoading } = useQuery({
    queryKey: ["reports", pid, from, to],
    queryFn: async () => {
      const f = new Date(from + "T00:00:00");
      const t = new Date(new Date(to + "T00:00:00").getTime() + 864e5);
      const [s, c] = await Promise.all([
        supabase.rpc("access_stats", { _property: pid, _from: f.toISOString(), _to: t.toISOString() }),
        supabase.from("access_credentials").select("status,expires_at,revoked_at,revoked_reason").eq("property_id", pid),
      ]);
      const creds = c.data ?? [];
      const now = Date.now();
      return {
        stats: s.data as unknown as Stats, f, days: Math.max(1, Math.round((t.getTime() - f.getTime()) / 864e5)),
        creds: {
          active: creds.filter((x) => x.status === "active" && new Date(x.expires_at).getTime() > now).length,
          expiring: creds.filter((x) => x.status === "active" && new Date(x.expires_at).getTime() > now && new Date(x.expires_at).getTime() < now + 30 * 864e5).length,
          expired: creds.filter((x) => x.status === "active" && new Date(x.expires_at).getTime() <= now).length,
          revoked: creds.filter((x) => x.status !== "active" && x.revoked_at && new Date(x.revoked_at) >= f && new Date(x.revoked_at) < t).length,
        },
      };
    },
  });
  return (
    <div>
      <PageHeader title="Reports & Analytics" description="All figures come from recorded access events."
        actions={
          <>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" aria-label="From" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" aria-label="To" />
            <Button variant="outline" disabled={!data} onClick={() => data && downloadCsv("access-report.csv", fillDays(data.stats.daily, data.f, data.days))}><Download className="mr-1 h-4 w-4" />CSV</Button>
          </>
        } />
      {isLoading || !data ? <Loading /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total attempts" value={data.stats.total} icon={Activity} />
            <StatCard label="Granted" value={data.stats.granted} icon={CheckCircle2} tone="success" />
            <StatCard label="Denied" value={data.stats.denied} icon={XCircle} tone="danger" />
            <StatCard label="Visitor entries" value={data.stats.visitor_entries} icon={Ticket} />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Card title="Daily activity" className="lg:col-span-2"><DailyChart data={fillDays(data.stats.daily, data.f, Math.min(data.days, 92))} /></Card>
            <Card title="Granted vs denied"><SplitChart granted={data.stats.granted} denied={data.stats.denied} /></Card>
            <Card title="Busiest entrances">
              {!data.stats.by_entrance.length ? <p className="text-sm text-muted-foreground">No data for this period.</p> : (
                <ul className="space-y-2 text-sm">{data.stats.by_entrance.map((e) => <li key={e.name} className="flex justify-between"><span>{e.name}</span><span className="text-muted-foreground">{e.count} · <span className="text-destructive">{e.denied} denied</span></span></li>)}</ul>
              )}
            </Card>
            <Card title="Denial reasons">
              {!data.stats.by_reason.length ? <p className="text-sm text-muted-foreground">No denied attempts.</p> : (
                <ul className="space-y-2 text-sm">{data.stats.by_reason.sort((a, b) => b.count - a.count).map((r) => <li key={r.reason} className="flex justify-between"><span>{reasonLabel(r.reason)}</span><span className="text-muted-foreground">{r.count}</span></li>)}</ul>
              )}
            </Card>
            <Card title="Credentials">
              <ul className="space-y-2 text-sm">
                <li className="flex justify-between"><span>Active</span><span>{data.creds.active}</span></li>
                <li className="flex justify-between"><span>Expiring in 30 days</span><span className="text-warning-foreground">{data.creds.expiring}</span></li>
                <li className="flex justify-between"><span>Expired (not reissued)</span><span>{data.creds.expired}</span></li>
                <li className="flex justify-between"><span>Revoked in period</span><span className="text-destructive">{data.creds.revoked}</span></li>
              </ul>
            </Card>
            <Card title="Hourly traffic" className="lg:col-span-2"><HourlyChart data={data.stats.hourly} /></Card>
            <Card title="Lock commands">
              {!Object.keys(data.stats.hardware).length ? <p className="text-sm text-muted-foreground">No data.</p> : (
                <ul className="space-y-2 text-sm">{Object.entries(data.stats.hardware).map(([k, v]) => <li key={k} className="flex justify-between"><span>{HARDWARE_LABELS[k] ?? k}</span><span>{v}</span></li>)}</ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

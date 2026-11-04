import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { PageHeader, EmptyState, Loading } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/notifications")({
  head: () => pageHead("Notifications", "Review your SmartLock account and access notifications."), component: Notifications });

function Notifications() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: async () => (await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100)).data ?? [],
  });
  const inv = () => { qc.invalidateQueries({ queryKey: ["notifications"] }); qc.invalidateQueries({ queryKey: ["unread"] }); };
  useEffect(() => {
    const ch = supabase.channel(`notif-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_user_id=eq.${user!.id}` }, inv)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);
  async function markAll() {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
    inv();
  }
  async function markOne(id: string) {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
    inv();
  }
  return (
    <div>
      <PageHeader title="Notifications" description="In-app alerts. Email delivery is not configured."
        actions={<Button variant="outline" onClick={markAll} disabled={!data?.some((n) => !n.read_at)}><CheckCheck className="mr-1 h-4 w-4" />Mark all read</Button>} />
      {isLoading ? <Loading /> : !data?.length ? <EmptyState icon={Bell} title="You're all caught up" text="Alerts about passes, denied attempts and devices appear here." /> : (
        <ul className="divide-y rounded-xl border bg-card">
          {data.map((n) => (
            <li key={n.id} className={cn("flex items-start gap-3 p-4", !n.read_at && "bg-accent/50")}>
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-primary")} />
              <div className="min-w-0 flex-1">
                <div className="font-medium">{n.title}</div>
                <div className="text-sm text-muted-foreground">{n.message}</div>
                <div className="mt-1 text-xs text-muted-foreground">{fmtDate(n.created_at)}</div>
              </div>
              <div className="flex shrink-0 gap-1">
                {n.link && <Button size="sm" variant="ghost" asChild><Link to={n.link as "/app"} onClick={() => markOne(n.id)}>Open</Link></Button>}
                {!n.read_at && <Button size="sm" variant="ghost" onClick={() => markOne(n.id)}>Mark read</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

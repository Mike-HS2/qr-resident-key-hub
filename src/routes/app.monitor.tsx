import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Radio } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader, RequireRole, NeedProperty, EmptyState, Loading } from "@/components/app/ui";
import { EventTable, EVENT_SELECT, type EventRow } from "@/components/app/EventTable";

export const Route = createFileRoute("/app/monitor")({
  head: () => pageHead("Live Access Monitor", "Monitor the latest SmartLock entrance decisions."),
  component: () => (
    <RequireRole roles={["super_admin", "property_admin", "security_guard"]}><NeedProperty><Monitor /></NeedProperty></RequireRole>
  ),
});

function Monitor() {
  const { activeProperty } = useAuth();
  const qc = useQueryClient();
  const key = ["monitor", activeProperty?.id];
  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("access_events").select(EVENT_SELECT).eq("property_id", activeProperty!.id).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data as unknown as EventRow[];
    },
  });
  useEffect(() => {
    const ch = supabase
      .channel(`monitor-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "access_events", filter: `property_id=eq.${activeProperty!.id}` }, () => {
        qc.invalidateQueries({ queryKey: ["monitor", activeProperty!.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [activeProperty, qc]);

  return (
    <div>
      <PageHeader title="Live Access Monitor" description="New scans appear here instantly."
        actions={<span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs font-medium"><Radio className="h-3.5 w-3.5 animate-pulse text-success" />Live</span>} />
      {isLoading ? <Loading /> : !data?.length ? <EmptyState icon={Activity} title="Waiting for activity" text="Scan a code from the QR Scanner to see it here." /> : <EventTable rows={data} tz={activeProperty?.timezone} />}
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { Activity, CheckCircle2, XCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader, StatCard, EmptyState } from "@/components/app/ui";

export const Route = createFileRoute("/app/")({ component: Overview });

function Overview() {
  const { activeProperty } = useAuth();
  const { data } = useQuery({
    queryKey: ["stats", activeProperty?.id],
    enabled: !!activeProperty,
    queryFn: async () => {
      const from = new Date(); from.setHours(0, 0, 0, 0);
      const { data } = await supabase.rpc("access_stats", { _property: activeProperty!.id, _from: from.toISOString(), _to: new Date(Date.now() + 864e5).toISOString() });
      return data as { total: number; granted: number; denied: number } | null;
    },
  });
  return (
    <div>
      <PageHeader title="Overview" description={activeProperty?.name ?? "No property selected"} />
      {!activeProperty ? (
        <EmptyState icon={Activity} title="No property yet" text="Property management screens are coming next." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Access attempts today" value={data?.total ?? 0} icon={Activity} />
          <StatCard label="Granted today" value={data?.granted ?? 0} icon={CheckCircle2} tone="success" />
          <StatCard label="Denied today" value={data?.denied ?? 0} icon={XCircle} tone="danger" />
        </div>
      )}
    </div>
  );
}

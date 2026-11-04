import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, ROLE_LABEL, type Role } from "@/lib/auth";
import { errMsg } from "@/lib/format";
import { PageHeader, RequireRole, NeedProperty, EmptyState, Loading, StatusBadge } from "@/components/app/ui";
import { InviteDialog } from "@/components/app/InviteDialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/app/personnel")({
  head: () => pageHead("Security Personnel", "Manage property guards and administrators."),
  component: () => <RequireRole roles={["super_admin", "property_admin"]}><NeedProperty><Personnel /></NeedProperty></RequireRole>,
});

function Personnel() {
  const { activeProperty, propertyRole, user } = useAuth();
  const pid = activeProperty!.id;
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["personnel", pid],
    queryFn: async () => {
      const { data, error } = await supabase.from("property_memberships").select("id,membership_role,status,user_id,profiles(full_name,email,account_status)").eq("property_id", pid).in("membership_role", ["security_guard", "property_admin"]).order("membership_role");
      if (error) throw error;
      return data;
    },
  });
  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from("property_memberships").update({ status }).eq("id", id);
    if (error) return void toast.error(errMsg(error));
    toast.success(status === "active" ? "Access restored" : "Access removed");
    qc.invalidateQueries({ queryKey: ["personnel", pid] });
  }
  const canManage = (role: Role, uid: string) => uid !== user?.id && (role === "security_guard" || propertyRole === "super_admin");
  return (
    <div>
      <PageHeader title="Security Personnel" description="Guards and administrators for this property." actions={<InviteDialog defaultRole="security_guard" label="Add personnel" />} />
      {isLoading ? <Loading /> : !data?.length ? <EmptyState icon={ShieldCheck} title="No personnel yet" text="Add security guards so they can use the scanner." /> : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Access</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {data.map((m) => (
                <TableRow key={m.id}>
                  <TableCell><div className="font-medium">{m.profiles?.full_name}</div><div className="text-xs text-muted-foreground">{m.profiles?.email}</div></TableCell>
                  <TableCell>{ROLE_LABEL[m.membership_role]}</TableCell>
                  <TableCell><StatusBadge status={m.status === "active" ? "active" : "suspended"} label={m.status} /></TableCell>
                  <TableCell className="text-right">
                    {canManage(m.membership_role, m.user_id) && (m.status === "active"
                      ? <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setStatus(m.id, "suspended")}>Suspend</Button>
                      : <Button size="sm" variant="ghost" onClick={() => setStatus(m.id, "active")}>Restore</Button>)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

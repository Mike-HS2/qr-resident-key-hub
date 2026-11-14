import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, UserPlus, UsersRound, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isAdminRole, isStaffRole } from "@/lib/auth";
import { useAccessPoints } from "@/lib/queries";
import { errMsg, fmtDate, groupPassStatus, reasonLabel } from "@/lib/format";
import { PageHeader, NeedProperty, Loading, StatusBadge, Card, EmptyState } from "@/components/app/ui";
import { VisitorQr } from "@/components/app/VisitorQr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GP_SELECT } from "./app.group-passes.index";

export const Route = createFileRoute("/app/group-passes/$id")({
  validateSearch: (s: Record<string, unknown>): { ap?: string | undefined } => ({ ap: typeof s["ap"] === "string" ? s["ap"] : undefined }),
  head: () => pageHead("Group Pass", "Verify and check in each member of a group pass."),
  component: () => <NeedProperty><Detail /></NeedProperty>,
});

function Detail() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const { activeProperty, propertyRole, user } = useAuth();
  const tz = activeProperty!.timezone;
  const { data: aps } = useAccessPoints(activeProperty!.id);
  const [apId, setApId] = useState(search.ap ?? "");
  const [token, setToken] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { const t = sessionStorage.getItem(`gp-token-${id}`); if (t) { setToken(t); sessionStorage.removeItem(`gp-token-${id}`); } }, [id]);
  const { data: g, isLoading, refetch } = useQuery({
    queryKey: ["group_pass", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("group_passes").select(GP_SELECT).eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
    refetchInterval: 15000,
  });
  useEffect(() => { if (!apId && aps?.length) setApId(g?.access_point_id ?? aps[0]!.id); }, [aps, apId, g?.access_point_id]);

  if (isLoading) return <Loading />;
  if (!g) return <EmptyState icon={UsersRound} title="Group pass not found" action={<Button asChild variant="outline"><Link to="/app/group-passes">Back</Link></Button>} />;
  const members = [...g.group_pass_members].sort((a, b) => Number(b.is_representative) - Number(a.is_representative));
  const entered = members.filter((m) => m.entered_at).length;
  const status = groupPassStatus(g, entered);
  const staff = isStaffRole(propertyRole);
  const canManage = isAdminRole(propertyRole) || g.resident_user_id === user?.id;
  const live = status === "active" || status === "pending";

  async function act(key: string, fn: () => PromiseLike<{ data: unknown; error: unknown }>, ok?: string) {
    setBusy(key);
    try {
      const { data, error } = await fn();
      if (error) throw error;
      const r = data as { decision?: string; reason_code?: string } | null;
      if (r?.decision === "denied") toast.error(`Entry denied: ${reasonLabel(r.reason_code ?? "")}`);
      else if (r?.decision === "granted") toast.success("Entry granted and recorded");
      else if (ok) toast.success(ok);
      await refetch();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(null); }
  }

  return (
    <div>
      <Link to="/app/group-passes" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Group passes</Link>
      <PageHeader title={`Group of ${g.representative_name}`} description={`Host: ${g.resident?.full_name || g.resident?.email}${g.units?.unit_number ? ` · Unit ${g.units.unit_number}` : ""}`}
        actions={<><StatusBadge status={status} />{canManage && live && <Button variant="outline" size="sm" disabled={!!busy} onClick={() => act("revoke", () => supabase.rpc("revoke_group_pass", { _pass: id } as never), "Group pass revoked")}>Revoke</Button>}</>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card title="Pass details">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-muted-foreground">Responsible person</dt><dd className="font-medium">{g.representative_name}</dd></div>
              <div><dt className="text-muted-foreground">People authorized</dt><dd className="font-medium">{entered} of {g.max_people} entered</dd></div>
              <div><dt className="text-muted-foreground">Valid from</dt><dd>{fmtDate(g.valid_from, tz)}</dd></div>
              <div><dt className="text-muted-foreground">Valid until</dt><dd>{fmtDate(g.expires_at, tz)}</dd></div>
              <div><dt className="text-muted-foreground">Entrance</dt><dd>{g.access_points?.name ?? "Any entrance"}</dd></div>
            </dl>
          </Card>
          <Card title="Members" actions={staff && status === "active" ? (
            <Select value={apId} onValueChange={setApId}><SelectTrigger className="h-8 w-48"><SelectValue placeholder="Entrance" /></SelectTrigger>
              <SelectContent>{aps?.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>) : undefined}>
            <ul className="divide-y">
              {members.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <div><span className="font-medium">{m.full_name}</span>{m.is_representative && <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-xs text-primary">Responsible</span>}
                    {m.entered_at && <span className="ml-2 text-xs text-muted-foreground">entered {fmtDate(m.entered_at, tz)}</span>}</div>
                  <div className="flex gap-1">
                    {m.entered_at ? <CheckCircle2 className="h-4 w-4 text-success" aria-label="Entered" /> : <>
                      {staff && status === "active" && <Button size="sm" disabled={!!busy || !apId} onClick={() => act(m.id, () => supabase.rpc("check_in_group_member", { _pass: id, _member: m.id, _access_point: apId } as never))}>{busy === m.id ? "Checking…" : "Check in"}</Button>}
                      {canManage && live && !m.is_representative && <Button size="icon" variant="ghost" aria-label={`Remove ${m.full_name}`} disabled={!!busy} onClick={() => act("rm" + m.id, () => supabase.rpc("remove_group_member", { _member: m.id } as never), "Member removed")}><X className="h-4 w-4" /></Button>}
                    </>}
                  </div>
                </li>
              ))}
            </ul>
            {canManage && live && members.length < g.max_people && (
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void act("add", () => supabase.rpc("add_group_member", { _pass: id, _name: name } as never), "Member added").then(() => setName("")); }}>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add a member's full name" />
                <Button type="submit" variant="outline" disabled={!!busy || name.trim().length < 2}><UserPlus className="mr-1 h-4 w-4" />Add</Button>
              </form>
            )}
          </Card>
        </div>
        {token && <VisitorQr token={token} name={`Group pass · ${g.representative_name}`} />}
      </div>
    </div>
  );
}

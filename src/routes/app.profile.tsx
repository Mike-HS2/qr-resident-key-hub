import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, ROLE_LABEL } from "@/lib/auth";
import { PageHeader, Card, Loading, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/app/profile")({
  head: () => pageHead("My Profile", "Manage your SmartLock profile and account password."), component: Profile });

function Profile() {
  const { user, ctx } = useAuth();
  const { data, refetch } = useQuery({ queryKey: ["me", user?.id], queryFn: async () => (await supabase.from("profiles").select("*").eq("id", user!.id).single()).data });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  useEffect(() => { if (data) { setName(data.full_name); setPhone(data.phone ?? ""); } }, [data]);
  if (!data) return <Loading />;
  async function save() {
    if (name.trim().length < 2) return void toast.error("Enter your full name");
    if (phone && !/^[+\d\s()-]{6,20}$/.test(phone)) return void toast.error("Enter a valid phone number");
    const { error } = await supabase.from("profiles").update({ full_name: name.trim(), phone: phone.trim() || null }).eq("id", user!.id);
    if (error) return void toast.error(error.message);
    await supabase.auth.updateUser({ data: { full_name: name.trim() } });
    toast.success("Profile saved"); refetch();
  }
  async function changePw() {
    if (pw.length < 8) return void toast.error("New password must be at least 8 characters");
    const { error } = await supabase.auth.updateUser({ password: pw, ...(cur ? { current_password: cur } : {}) } as { password: string });
    if (error) return void toast.error(error.message);
    toast.success("Password updated"); setPw(""); setCur("");
  }
  return (
    <div className="max-w-2xl">
      <PageHeader title="My Profile" />
      <Card title="Account" className="mb-6">
        <dl className="mb-4 grid grid-cols-2 gap-3 text-sm">
          <dt className="text-muted-foreground">Email</dt><dd>{data.email}</dd>
          <dt className="text-muted-foreground">Resident ID</dt><dd className="font-mono text-xs">{data.resident_code}</dd>
          <dt className="text-muted-foreground">Status</dt><dd><StatusBadge status={data.account_status} /></dd>
          <dt className="text-muted-foreground">Access</dt>
          <dd>{ctx?.is_super_admin ? "Super Administrator" : ctx?.memberships.map((m) => `${ROLE_LABEL[m.role]} · ${m.property_name}`).join(", ")}</dd>
        </dl>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Full name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Phone (optional)</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        </div>
        <Button className="mt-4" onClick={save}>Save profile</Button>
      </Card>
      <Card title="Change password">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Current password</Label><Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></div>
          <div className="space-y-1.5"><Label>New password</Label><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></div>
        </div>
        <Button className="mt-4" variant="outline" onClick={changePw}>Update password</Button>
      </Card>
    </div>
  );
}

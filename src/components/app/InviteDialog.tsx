import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { UserPlus, Loader2 } from "lucide-react";
import { inviteMember } from "@/lib/invite.functions";
import { useAuth } from "@/lib/auth";
import { useUnits } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";

type R = "resident" | "security_guard" | "property_admin";

export function InviteDialog({ defaultRole, label }: { defaultRole: R; label: string }) {
  const { activeProperty, propertyRole } = useAuth();
  const { data: units } = useUnits(activeProperty?.id);
  const invite = useServerFn(inviteMember);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<R>(defaultRole);
  const [unit, setUnit] = useState<string>("none");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return void toast.error("Enter a valid email address");
    if (name.trim().length < 2) return void toast.error("Enter the person's full name");
    setBusy(true);
    try {
      const res = await invite({ data: { email: email.trim(), full_name: name.trim(), property_id: activeProperty!.id, role, unit_id: role === "resident" && unit !== "none" ? unit : null, redirect_origin: window.location.origin } });
      if (!res.ok) return void toast.error(res.error);
      toast.success(res.invited ? `Invitation emailed to ${email}` : `${name} was added to the property`);
      qc.invalidateQueries();
      setOpen(false); setEmail(""); setName(""); setUnit("none");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button disabled={!activeProperty}><UserPlus className="mr-1 h-4 w-4" />{label}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{label}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">New people receive an email to set their password. Existing accounts are added immediately.</p>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>Full name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as R)}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="resident">Resident</SelectItem>
                <SelectItem value="security_guard">Security Guard</SelectItem>
                {propertyRole === "super_admin" && <SelectItem value="property_admin">Property Administrator</SelectItem>}
              </SelectContent>
            </Select>
          </div>
          {role === "resident" && (
            <div className="space-y-1.5"><Label>Unit</Label>
              <Select value={unit} onValueChange={setUnit}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="none">Assign later</SelectItem>{units?.map((u) => <SelectItem key={u.id} value={u.id}>{u.unit_number}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter><Button onClick={submit} disabled={busy}>{busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Send</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

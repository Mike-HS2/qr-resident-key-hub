import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAccessPoints, useProperty } from "@/lib/queries";
import { errMsg } from "@/lib/format";
import { PageHeader, NeedProperty, RequireRole, Card } from "@/components/app/ui";
import { VisitorQr } from "@/components/app/VisitorQr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/app/visitors/new")({
  head: () => pageHead("New Visitor Pass", "Create a time-limited visitor access pass."),
  component: () => <RequireRole roles={["super_admin", "property_admin", "resident"]}><NeedProperty><NewPass /></NeedProperty></RequireRole>,
});

/** "YYYY-MM-DDTHH:mm" for the current moment in a time zone */
function localNow(tz: string, addHours = 0) {
  const d = new Date(Date.now() + addHours * 3600e3);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}

function NewPass() {
  const { activeProperty } = useAuth();
  const tz = activeProperty!.timezone;
  const { data: prop } = useProperty(activeProperty!.id);
  const { data: aps } = useAccessPoints(activeProperty!.id);
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [from, setFrom] = useState(localNow(tz));
  const [to, setTo] = useState(localNow(tz, 4));
  const [ap, setAp] = useState("any");
  const [usage, setUsage] = useState("single_use");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ id: string; token: string; status: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return void toast.error("Enter the visitor's name");
    if (to <= from) return void toast.error("The end time must be after the start time");
    setBusy(true);
    const { data, error } = await supabase.rpc("create_visitor_pass", {
      _property: activeProperty!.id, _visitor_name: name, _contact: contact, _access_point: (ap === "any" ? null : ap) as string,
      _valid_from_local: from + ":00", _expires_local: to + ":00", _usage: usage,
    });
    setBusy(false);
    if (error) return void toast.error(errMsg(error));
    setCreated(data as { id: string; token: string; status: string });
    qc.invalidateQueries({ queryKey: ["visitors"] });
    toast.success("Visitor pass created");
  }

  if (created)
    return (
      <div className="mx-auto max-w-md">
        <PageHeader title="Pass created" description={created.status === "pending" ? "This pass needs administrator approval before it works." : "The pass is ready to share."} />
        <VisitorQr token={created.token} name={name} />
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" asChild><Link to="/app/visitors/$id" params={{ id: created.id }}>View pass</Link></Button>
          <Button asChild><Link to="/app/visitors">All passes</Link></Button>
        </div>
      </div>
    );

  return (
    <div className="mx-auto max-w-xl">
      <Link to="/app/visitors" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Visitors</Link>
      <PageHeader title="New visitor pass" description={`Times are in the property's time zone (${tz}). Maximum length: ${prop?.max_visitor_pass_hours ?? 24} hours.`} />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5"><Label>Visitor name</Label><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} /></div>
          <div className="space-y-1.5"><Label>Contact (optional)</Label><Input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Only if the guard needs it" maxLength={100} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>From</Label><Input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Until</Label><Input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Entrance</Label>
              <Select value={ap} onValueChange={setAp}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="any">Any visitor entrance</SelectItem>{aps?.filter((a) => a.allowed_credential_types.includes("visitor")).map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>
            </div>
            <div className="space-y-1.5"><Label>Usage</Label>
              <Select value={usage} onValueChange={setUsage}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="single_use">Single entry</SelectItem><SelectItem value="reusable">Reusable during window</SelectItem></SelectContent></Select>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Create pass</Button>
        </form>
      </Card>
    </div>
  );
}

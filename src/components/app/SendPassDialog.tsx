import { useState } from "react";
import { toast } from "sonner";
import { Send, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { errMsg } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";

const PRESETS = [
  { key: "1w", label: "1 week", months: 0, days: 7 },
  { key: "1m", label: "1 month", months: 1, days: 0 },
  { key: "3m", label: "3 months", months: 3, days: 0 },
  { key: "6m", label: "6 months", months: 6, days: 0 },
  { key: "1y", label: "1 year", months: 12, days: 0 },
  { key: "custom", label: "Custom date", months: 0, days: 0 },
  { key: "none", label: "Message only", months: 0, days: 0 },
] as const;

export function expiryFor(key: string, now = new Date(), custom?: string): Date | null {
  if (key === "none") return null;
  if (key === "custom") return custom ? new Date(custom + "T23:59:59") : null;
  const p = PRESETS.find((x) => x.key === key);
  if (!p) return null;
  const d = new Date(now);
  d.setMonth(d.getMonth() + p.months);
  d.setDate(d.getDate() + p.days);
  return d;
}

export function SendPassDialog({ userId, propertyId, name, onDone }: { userId: string; propertyId: string; name: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<string>("1m");
  const [custom, setCustom] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const exp = expiryFor(preset, new Date(), custom);

  async function send() {
    if (preset === "none" && !msg.trim()) return void toast.error("Write a message to send");
    if (preset === "custom" && (!exp || exp <= new Date())) return void toast.error("Pick a future date");
    setBusy(true);
    try {
      const { error } = await supabase.rpc("send_resident_pass", { _user: userId, _property: propertyId, _expires_at: exp ? exp.toISOString() : (null as unknown as string), _message: msg.trim() });
      if (error) return void toast.error(errMsg(error));
      toast.success(exp ? `Pass sent to ${name}` : `Message sent to ${name}`);
      setOpen(false); setMsg(""); setPreset("1m");
      onDone();
    } finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Send className="mr-1 h-4 w-4" />Send pass / message</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Send to {name}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Pass length</Label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <Button key={p.key} type="button" size="sm" variant={preset === p.key ? "default" : "outline"} onClick={() => setPreset(p.key)}>{p.label}</Button>
              ))}
            </div>
            {preset === "custom" && <Input type="date" value={custom} onChange={(e) => setCustom(e.target.value)} />}
            <p className="text-xs text-muted-foreground">
              {exp ? `New QR pass valid until ${exp.toLocaleDateString()}. Their current pass is replaced.` : preset === "none" ? "No pass is issued — just your message." : "Choose a date."}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label>Message {preset === "none" ? "" : "(optional)"}</Label>
            <Textarea rows={4} maxLength={1000} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="e.g. Welcome to the building! Your pass is ready in the app." />
          </div>
        </div>
        <DialogFooter><Button onClick={send} disabled={busy}>{busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Send</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

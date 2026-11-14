import { pageHead } from "@/lib/page-head";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, CameraOff, CheckCircle2, XCircle, Keyboard, Hand, Loader2, ScanLine, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAccessPoints } from "@/lib/queries";
import { reasonLabel, HARDWARE_LABELS, errMsg, fmtDate } from "@/lib/format";
import { PageHeader, RequireRole, NeedProperty, Card, EmptyState } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { CameraQueue, cameraError, scanBox, stopCamera } from "@/lib/qr-camera";

export const Route = createFileRoute("/app/scanner")({
  head: () => pageHead("QR Scanner", "Verify resident and visitor QR access at an entrance."),
  component: () => (
    <RequireRole roles={["super_admin", "property_admin", "security_guard"]}>
      <NeedProperty><Scanner /></NeedProperty>
    </RequireRole>
  ),
});

type Result = {
  decision: "granted" | "denied"; reason_code: string; reference: string | null; timestamp: string;
  access_point: string; subject_label?: string | null; subject_kind?: string; hardware_status?: string; duplicate?: boolean;
};

type Html5QrcodeT = import("html5-qrcode").Html5Qrcode;

function Scanner() {
  const { activeProperty } = useAuth();
  const { data: aps } = useAccessPoints(activeProperty?.id);
  const [apId, setApId] = useState<string>("");
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [camId, setCamId] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [camErr, setCamErr] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState("");
  const scanner = useRef<Html5QrcodeT | null>(null);
  const lifecycle = useRef(0);
  const cameraQueue = useRef(new CameraQueue());
  const mounted = useRef(true);
  const cameraBusy = useRef(false);
  const verifyRef = useRef(verify);
  verifyRef.current = verify;
  const requestVersion = useRef(0);
  const [starting, setStarting] = useState(false);
  const lock = useRef(false);
  const navigate = useNavigate();
  const apRef = useRef(apId);
  apRef.current = apId;

  useEffect(() => {
    if (aps && !aps.some((a) => a.id === apId)) setApId(aps.find((a) => a.status === "enabled")?.id ?? aps[0]?.id ?? "");
  }, [aps, apId]);

  useEffect(() => {
    setResult(null);
    lock.current = false;
    ++requestVersion.current;
    setBusy(false);
    try { scanner.current?.resume(); } catch { /* not paused */ }
  }, [activeProperty?.id, apId]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      ++lifecycle.current;
      ++requestVersion.current;
      void cameraQueue.current.run(() => stopCamera(scanner.current));
    };
  }, []);

  async function verify(token: string, method: "qr" | "manual_token") {
    if (lock.current || !apRef.current) return;
    lock.current = true;
    const request = ++requestVersion.current;
    setBusy(true);
    try {
      if (token.trim().startsWith("SLG.")) {
        const { data: g, error: ge } = await supabase.rpc("lookup_group_pass", { _token: token.trim() });
        if (request !== requestVersion.current) return;
        if (ge) throw ge;
        void navigate({ to: "/app/group-passes/$id", params: { id: (g as { id: string }).id }, search: { ap: apRef.current } });
        return;
      }
      const { data, error } = await supabase.rpc("verify_access", { _token: token, _access_point: apRef.current, _method: method });
      if (request !== requestVersion.current) return;
      if (error) throw error;
      setResult(data as unknown as Result);
      try { if (scanner.current?.isScanning) scanner.current.pause(); } catch { /* camera stopped during verification */ }
    } catch (error) {
      if (request !== requestVersion.current) return;
      toast.error(errMsg(error));
      lock.current = false;
    } finally {
      if (request === requestVersion.current) setBusy(false);
    }
  }

  async function start(cameraId = camId) {
    if (cameraBusy.current) return;
    cameraBusy.current = true;
    const operation = ++lifecycle.current;
    setStarting(true);
    setCamErr(null);
    await cameraQueue.current.run(async () => {
      try {
        if (!mounted.current || operation !== lifecycle.current) return;
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error("HTTPS mediaDevices unavailable");
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!mounted.current || operation !== lifecycle.current) return;
        await stopCamera(scanner.current);
        if (!scanner.current) scanner.current = new Html5Qrcode("qr-reader", { verbose: false });
        const instance = scanner.current;
        // Request the rear camera directly, without opening a second permission stream first.
        await instance.start(cameraId || { facingMode: "environment" }, { fps: 10, qrbox: scanBox },
          (text) => { if (mounted.current && operation === lifecycle.current) void verifyRef.current(text, "qr"); }, () => {});
        if (!mounted.current || operation !== lifecycle.current) { await stopCamera(instance); return; }
        setRunning(true);
        if (lock.current) { try { instance.pause(); } catch { /* already paused */ } }
        // Labels and device IDs are available once permission has been granted.
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          if (!mounted.current || operation !== lifecycle.current) return;
          const cams = devices.filter((device) => device.kind === "videoinput");
          setCameras(cams.map((device, index) => ({ id: device.deviceId, label: device.label || `Camera ${index + 1}` })));
          const video = document.querySelector<HTMLVideoElement>("#qr-reader video");
          const stream = video?.srcObject as MediaStream | null;
          setCamId(stream?.getVideoTracks()[0]?.getSettings().deviceId ?? cameraId);
        } catch { /* Scanning still works if device enumeration is unavailable. */ }
      } catch (error) {
        await stopCamera(scanner.current);
        if (mounted.current && operation === lifecycle.current) { setRunning(false); setCamErr(cameraError(error)); }
      } finally {
        if (mounted.current && operation === lifecycle.current) setStarting(false);
        cameraBusy.current = false;
      }
    });
  }

  async function stop() {
    const operation = ++lifecycle.current;
    setStarting(true);
    await cameraQueue.current.run(async () => {
      await stopCamera(scanner.current);
      if (mounted.current && operation === lifecycle.current) { setRunning(false); setStarting(false); }
    });
  }

  function next() {
    if (busy) return;
    setResult(null);
    lock.current = false;
    try { scanner.current?.resume(); } catch { /* not paused */ }
  }

  if (aps && !aps.length) return <EmptyState icon={ScanLine} title="No entrances configured" text="Add an entrance under Properties & Units before scanning." />;

  return (
    <div>
      <PageHeader title="QR Scanner" description="Every code is verified by the server before access is granted." actions={<ManualOverride apId={apId} disabled={busy} onDone={(r) => { ++requestVersion.current; lock.current = true; setResult(r); try { if (scanner.current?.isScanning) scanner.current.pause(); } catch { /* already paused */ } }} />} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1 space-y-1.5">
              <Label>Entrance</Label>
              <Select value={apId} onValueChange={setApId}>
                <SelectTrigger><SelectValue placeholder="Choose entrance" /></SelectTrigger>
                <SelectContent>{aps?.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}{a.status !== "enabled" ? " (disabled)" : ""}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {cameras.length > 1 && (
              <div className="min-w-[180px] space-y-1.5">
                <Label>Camera</Label>
                <Select value={camId} disabled={starting} onValueChange={async (v) => { setCamId(v); if (running) { await stop(); await start(v); } }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{cameras.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            {running ? <Button variant="outline" disabled={starting} onClick={stop}><CameraOff className="mr-1 h-4 w-4" />Stop camera</Button> : <Button onClick={() => start()} disabled={!apId || starting}><Camera className="mr-1 h-4 w-4" />{starting ? "Starting…" : "Start camera"}</Button>}
          </div>
          <div className="relative overflow-hidden rounded-2xl border bg-sidebar">
            <div id="qr-reader" className="min-h-72 w-full [&_video]:max-w-full [&_video]:object-contain" />
            {!running && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-sidebar-foreground">
                <Camera className="h-10 w-10 opacity-60" />
                <p className="mt-3 text-sm">{camErr ?? "Start the camera, then hold the QR code inside the frame."}</p>
                {camErr && <div className="mt-3 flex flex-wrap justify-center gap-2"><Button size="sm" disabled={starting} onClick={() => start()}>Retry</Button><Button size="sm" variant="outline" className="text-foreground" asChild><a href="/app/scanner" target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-1 h-4 w-4" />Open scanner in new tab</a></Button></div>}
              </div>
            )}
            <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-card/90 px-3 py-1 text-xs font-medium">
              <span className={cn("h-2 w-2 rounded-full", running ? "bg-success" : "bg-muted-foreground")} />
              {busy ? "Verifying…" : running ? result ? "Scan paused" : "Ready to scan" : "Camera off"}
            </div>
          </div>
          <Card title="Manual code entry">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) verify(manual.trim(), "manual_token"); }}>
              <Input placeholder="Paste or type the code (SLR… / SLV…)" value={manual} onChange={(e) => setManual(e.target.value)} />
              <Button type="submit" disabled={busy || !apId}><Keyboard className="mr-1 h-4 w-4" />Verify</Button>
            </form>
          </Card>
        </div>
        <ResultPanel result={result} busy={busy} onNext={() => { next(); setManual(""); }} tz={activeProperty?.timezone} />
      </div>
    </div>
  );
}

function ResultPanel({ result, busy, onNext, tz }: { result: Result | null; busy: boolean; onNext: () => void; tz?: string | undefined }) {
  if (busy) return <div className="flex items-center justify-center rounded-2xl border bg-card p-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!result) return <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground"><ScanLine className="mb-3 h-8 w-8" />Waiting for a code…</div>;
  const ok = result.decision === "granted";
  return (
    <div className={cn("rounded-2xl border-2 p-6", ok ? "border-success bg-success/8" : "border-destructive bg-destructive/8")} role="status" aria-live="assertive">
      {ok ? <CheckCircle2 className="h-14 w-14 text-success" /> : <XCircle className="h-14 w-14 text-destructive" />}
      <div className={cn("mt-3 font-display text-3xl font-bold", ok ? "text-success" : "text-destructive")}>{ok ? "ACCESS GRANTED" : "ACCESS DENIED"}</div>
      {!ok && <div className="mt-1 font-medium">{reasonLabel(result.reason_code)}</div>}
      {result.subject_label && <div className="mt-3 text-lg font-semibold">{result.subject_label}</div>}
      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Entrance</dt><dd>{result.access_point}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Time</dt><dd>{fmtDate(result.timestamp, tz)}</dd></div>
        {result.reference && <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Reference</dt><dd className="font-mono text-xs">{result.reference}</dd></div>}
        {result.hardware_status && <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Lock</dt><dd>{HARDWARE_LABELS[result.hardware_status] ?? result.hardware_status}</dd></div>}
      </dl>
      {result.duplicate && <p className="mt-3 text-xs text-muted-foreground">Repeated scan — showing the earlier decision. No new unlock was sent.</p>}
      <Button className="mt-6 w-full" onClick={onNext}>Scan next</Button>
    </div>
  );
}

function ManualOverride({ apId, onDone, disabled }: { apId: string; onDone: (r: Result) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [reason, setReason] = useState("");
  const [decision, setDecision] = useState<"granted" | "denied">("granted");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  async function submit() {
    if (savingRef.current) return;
    savingRef.current = true; setSaving(true);
    try {
    const { data, error } = await supabase.rpc("record_manual_override", { _access_point: apId, _decision: decision, _subject: subject, _reason: reason });
    if (error) return void toast.error(errMsg(error));
    toast.success("Manual decision recorded in the audit trail");
    onDone(data as unknown as Result);
    setOpen(false); setSubject(""); setReason("");
    } catch (error) { toast.error(errMsg(error)); }
    finally { savingRef.current = false; setSaving(false); }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline" disabled={!apId || disabled}><Hand className="mr-1 h-4 w-4" />Manual entry</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Record a manual entry decision</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Manual decisions are logged separately from QR verification and notify administrators.</p>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>Person</Label><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Delivery — courier name" /></div>
          <div className="space-y-1.5"><Label>Decision</Label>
            <Select value={decision} onValueChange={(v) => setDecision(v as "granted" | "denied")}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="granted">Allow entry</SelectItem><SelectItem value="denied">Refuse entry</SelectItem></SelectContent></Select>
          </div>
          <div className="space-y-1.5"><Label>Reason (required)</Label><Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is a manual decision needed?" /></div>
        </div>
        <DialogFooter><Button onClick={submit} disabled={saving || reason.trim().length < 5 || subject.trim().length < 2}>Record decision</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

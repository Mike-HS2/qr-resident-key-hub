import { useState } from "react";
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, CircleX, LockKeyhole, Mail, RotateCcw, ScanLine, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";

type Stage = { title: string; caption: string; action: string; screen: "welcome" | "invite" | "login" | "setup" | "dashboard" | "manage" | "scan" | "pass" | "result" };
const welcome: Stage = { title: "Before sign-in", caption: "Start on the public SmartLock page. No private property records are visible yet.", action: "Sign in", screen: "welcome" };
const login: Stage = { title: "Sign in", caption: "Use email and password or Google. The account's existing assignments determine its role—not a role choice on the sign-in form.", action: "Sign in", screen: "login" };
const invite: Stage = { title: "Accept the invitation", caption: "An administrator invites this account to a property with the appropriate role. The invitation connects the person to the assigned building.", action: "Accept invitation", screen: "invite" };

const journeys: Record<string, readonly Stage[]> = {
  "super-administrator": [welcome, { ...login, caption: "On a new system, create and confirm an account, then sign in. An existing Super Administrator signs in normally." },
    { title: "Initial system setup", caption: "Only when no Super Administrator exists can the first signed-in account claim the initial role. Existing administrators skip this step.", action: "Claim Super Administrator", screen: "setup" },
    { title: "System overview", caption: "Open the console with system-wide oversight and select a property, or create the first one.", action: "New property", screen: "dashboard" },
    { title: "Create the property", caption: "Save the property details, then configure its units, entrances, and assigned administrators.", action: "Create property", screen: "manage" },
    { title: "Property ready", caption: "The property is available for resident setup and staff assignment. Access rules still apply to every scan.", action: "Start again", screen: "result" }],
  "property-administrator": [welcome, invite, login,
    { title: "Property overview", caption: "The assigned property opens with resident management, personnel, reports, and access tools.", action: "Open resident", screen: "dashboard" },
    { title: "Send a resident pass", caption: "Select a resident, set the credential duration, and include an optional message. This example uses a one-month duration.", action: "Send pass / message", screen: "manage" },
    { title: "Pass issued", caption: "The resident receives an in-app notice and can open a rotating QR under My Access Pass. This presentation does not issue a real credential.", action: "Start again", screen: "result" }],
  "security-guard": [welcome, invite, login,
    { title: "Guard overview", caption: "The guard sees entrance verification, the live monitor, entry history, and device visibility for the assigned property.", action: "Open QR Scanner", screen: "dashboard" },
    { title: "Scan at the entrance", caption: "Choose an entrance and allow camera access in the real app. The system verifies the presented resident or visitor code; a group code opens member check-in.", action: "Scan example pass", screen: "scan" },
    { title: "Verification result", caption: "A valid pass produces a granted record. An expired or revoked pass is denied. A real door opens only through connected, eligible hardware.", action: "Start again", screen: "result" }],
  resident: [welcome, invite, login,
    { title: "Resident overview", caption: "The assigned resident sees their own access, visitor passes, notifications, and entry history. A credential must be issued by an administrator.", action: "Open My Access Pass", screen: "dashboard" },
    { title: "My Access Pass", caption: "Show the current QR at the entrance. The credential has its own expiry; the displayed scan code refreshes every minute.", action: "Present example QR", screen: "pass" },
    { title: "Entry recorded", caption: "A guard scans the code and the system checks it. The resident can review the resulting personal access record.", action: "Start again", screen: "result" }],
};

export function RoleWalkthrough({ roleId, roleName }: { roleId: string; roleName: string }) {
  const [index, setIndex] = useState(0);
  const [denied, setDenied] = useState(false);
  const stages = journeys[roleId];
  const stage = stages?.[index];
  if (!stages || !stage) return null;
  const last = index === stages.length - 1;
  const guard = roleId === "security-guard";
  const resident = roleId === "resident";
  function move(next: number) { setIndex(next); setDenied(false); }
  const advance = () => move(last ? 0 : index + 1);

  return <div className="mb-10">
    <div className="hidden print:block"><h3 className="font-semibold">Before sign-in → account access → daily use</h3><p className="mt-2 text-sm text-muted-foreground">{stages.map(s => s.title).join(" → ")}</p></div>
    <div className="no-print" role="region" aria-label={`${roleName} interactive walkthrough`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-semibold">Screen-by-screen journey</h3><span className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><span className="h-2 w-2 rounded-full bg-warning" />Illustrative demo · no live changes</span></div>
      <ol className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-label={`${roleName} demo steps`}>
        {stages.map((s, i) => <li key={s.title}><Button variant={index === i ? "secondary" : "ghost"} aria-current={index === i ? "step" : undefined} onClick={() => move(i)} className={`h-full min-h-14 w-full justify-start whitespace-normal rounded-md border px-3 py-2 text-left text-xs ${index === i ? "border-primary text-primary" : "border-border text-muted-foreground"}`}><span className="font-mono">0{i + 1}</span>{s.title}</Button></li>)}
      </ol>
      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="flex items-center justify-between gap-3 border-b bg-muted px-4 py-3"><span className="flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole className="h-3.5 w-3.5" />SmartLock / {stage.title}</span><span className="shrink-0 font-mono text-xs">{index + 1} / {stages.length}</span></div>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex min-h-[390px] min-w-0 flex-col p-5 sm:p-8">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3"><Logo /><span className="text-xs text-muted-foreground">{stage.screen === "welcome" || stage.screen === "login" ? "Residential access management" : roleName}</span></div>
            <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center">
              {stage.screen === "welcome" && <><h4 className="text-3xl font-semibold">SmartLock</h4><p className="mt-3 text-muted-foreground">QR-based access control & resident management</p><div className="my-7 flex items-center gap-4 border-y py-5"><Building2 className="h-8 w-8 text-primary" /><span className="text-sm">Residents · Guests · Security · Properties</span></div></>}
              {stage.screen === "invite" && <><Mail className="mb-4 h-9 w-9 text-primary" /><h4 className="text-2xl font-semibold">You're invited to SmartLock</h4><dl className="my-6 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Property</dt><dd>Example Residence</dd></div><div><dt className="text-muted-foreground">Assigned role</dt><dd>{roleName}</dd></div></dl></>}
              {stage.screen === "login" && <><h4 className="text-2xl font-semibold">Welcome back</h4><p className="mb-5 mt-1 text-sm text-muted-foreground">Sign in to SmartLock</p><div className="space-y-4 text-sm"><div><p className="mb-1 font-medium">Email</p><div className="rounded-md border bg-background px-3 py-2 text-muted-foreground">presenter@example.com</div></div><div><p className="mb-1 font-medium">Password</p><div className="rounded-md border bg-background px-3 py-2 text-muted-foreground">••••••••••••</div></div></div><p className="my-4 text-xs text-primary">Forgot password?</p></>}
              {stage.screen === "setup" && <><ShieldCheck className="mb-4 h-9 w-9 text-primary" /><h4 className="text-2xl font-semibold">Initial system setup</h4><p className="my-5 text-muted-foreground">No system administrator exists yet.</p></>}
              {stage.screen === "dashboard" && <><h4 className="text-2xl font-semibold">{resident ? "My overview" : "Overview"}</h4><p className="mt-1 text-sm text-muted-foreground">Example Residence</p><div className="my-6 grid gap-3 sm:grid-cols-3">{(resident ? ["My Access Pass", "Visitor passes", "Notifications"] : guard ? ["QR Scanner", "Live Access Monitor", "Access Logs"] : ["Residents", "Properties & Units", "Reports & Analytics"]).map(label => <div key={label} className="border-l-2 border-primary py-4 pl-3 text-sm font-medium">{label}</div>)}</div></>}
              {stage.screen === "manage" && <><h4 className="text-2xl font-semibold">{roleId === "super-administrator" ? "New property" : "Send pass / message"}</h4><dl className="my-6 space-y-4 text-sm">{(roleId === "super-administrator" ? [["Name", "Example Residence"], ["Address", "Example property address"], ["Time zone", "Asia/Manila"]] : [["Resident", "Alex Rivera · Unit 204"], ["Duration", "1 month"], ["Message", "Your updated access pass is ready."]]).map(([label, value]) => <div key={label}><dt className="mb-1 text-muted-foreground">{label}</dt><dd className="rounded-md border bg-background px-3 py-2">{value}</dd></div>)}</dl></>}
              {(stage.screen === "scan" || stage.screen === "pass") && <><h4 className="text-2xl font-semibold">{guard ? "QR Scanner" : "My Access Pass"}</h4><p className="mt-2 text-sm text-muted-foreground">{guard ? "Example Residence · Main entrance" : "Alex Rivera · Unit 204"}</p><div className="my-5 flex flex-wrap items-center justify-center gap-6 border-y py-5"><div className="showcase-qr p-3"><QRCodeSVG value="SMARTLOCK-WORKFLOW-DEMO-NOT-AN-ACCESS-PASS" size={128} /></div><div className="text-sm">{guard ? <><ScanLine className="mb-2 h-7 w-7 text-primary" /><p>Example camera input</p></> : <><p className="font-medium text-success">Active credential</p><p className="mt-2 text-muted-foreground">QR refresh · every 60 seconds</p></>}<p className="mt-3 text-xs text-muted-foreground">Illustrative QR · not an access pass</p></div></div></>}
              {stage.screen === "result" && <><div className={`mb-4 ${denied ? "text-destructive" : "text-success"}`}>{denied ? <CircleX className="h-10 w-10" /> : <CheckCircle2 className="h-10 w-10" />}</div><h4 className="text-2xl font-semibold">{guard || resident ? denied ? "ACCESS DENIED" : "ACCESS GRANTED" : roleId === "super-administrator" ? "Property created" : "Pass sent"}</h4><p className="my-4 text-sm text-muted-foreground">{guard || resident ? denied ? "Example reason: credential expired. No unlock command." : "Example entry recorded · Main entrance · Simulation only" : roleId === "super-administrator" ? "Example Residence · Ready for units and personnel" : "Alex Rivera · In-app notification delivered in this example"}</p>{guard && <Button variant="outline" className="mb-4 self-start" onClick={() => setDenied(!denied)}>{denied ? "Show valid pass" : "Show expired pass"}</Button>}</>}
              <Button onClick={advance} className="mt-2 w-full sm:w-auto sm:self-start">{last ? <RotateCcw /> : <ArrowRight />}{stage.action}</Button>
              {stage.screen === "login" && <Button variant="outline" onClick={advance} className="mt-3 w-full sm:w-auto sm:self-start">Continue with Google</Button>}
            </div>
          </div>
          <aside className="border-t bg-muted/50 p-5 lg:border-l lg:border-t-0" aria-live="polite"><p className="font-mono text-xs uppercase text-primary">Step {index + 1} · {roleName}</p><h4 className="mt-4 text-xl font-semibold">{stage.title}</h4><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{stage.caption}</p></aside>
        </div>
        <div className="flex items-center justify-between gap-3 border-t px-4 py-3"><Button variant="ghost" onClick={() => move(index - 1)} disabled={index === 0}><ArrowLeft />Back</Button><Button variant="outline" onClick={advance}>{last ? "Restart" : "Next step"}{last ? <RotateCcw /> : <ArrowRight />}</Button></div>
      </div>
    </div>
  </div>;
}
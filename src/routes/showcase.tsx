import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ArrowDown, ArrowRight, Activity, Bell, Building2, CheckCircle2, Code2, Cpu, Database, ExternalLink, Fingerprint, Globe, KeyRound, LockKeyhole, Monitor, Printer, QrCode, ScanLine, ScrollText, Settings, ShieldCheck, Ticket, Users, UsersRound } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/showcase")({
  head: () => pageHead("Project Showcase", "SmartLock academic project presentation: QR-based residential access, features, technology stack, architecture, security, demonstration, and limitations."),
  component: Showcase,
});

const chapters = [
  ["overview", "Project overview"], ["features", "Features & users"], ["workflow", "Access workflow"],
  ["technology", "Technology stack"], ["architecture", "System architecture"],
  ["security", "Security design"], ["demo", "Demonstration"], ["evaluation", "Evaluation & next steps"],
] as const;

const features = [
  { icon: QrCode, title: "Resident access", text: "Personal credentials with expiry dates, rotating QR codes, lost-pass reporting, revocation, and reissue." },
  { icon: Ticket, title: "Visitor passes", text: "Time-limited guest passes, single-use or reusable access, and entrance-specific permissions." },
  { icon: UsersRound, title: "Group entry", text: "A named representative, resident and unit, member list, entry limit, validity window, and individual check-in records." },
  { icon: ScanLine, title: "Camera scanning", text: "Phone or tablet QR reading, manual code entry, and clear access-granted or access-denied results." },
  { icon: Building2, title: "Property management", text: "Buildings, units, entrances, resident invitations, staff assignments, and property switching." },
  { icon: Activity, title: "Access monitoring", text: "A live monitor, searchable entry history, reports, and exportable records for review." },
  { icon: Bell, title: "Resident communication", text: "In-app notifications and administrator messages, with configurable resident pass duration." },
  { icon: Cpu, title: "Doors & devices", text: "Registered controller integration, device status, unlock commands, and explicitly labeled simulation." },
  { icon: Settings, title: "Account & administration", text: "Email/password and Google sign-in, password recovery, profiles, personnel, property settings, and help." },
];

const stack = [
  { icon: Code2, layer: "Interface", name: "React 19 + TypeScript", detail: "Reusable screens and typed application code." },
  { icon: Globe, layer: "Application framework", name: "TanStack Start + Router", detail: "Full-stack web application, typed navigation, route metadata, and server functions." },
  { icon: Monitor, layer: "Design system", name: "Tailwind CSS + Radix UI", detail: "Semantic design tokens, accessible controls, and layouts for desktop and mobile." },
  { icon: Database, layer: "Cloud services", name: "Lovable Cloud + PostgreSQL", detail: "Hosted relational data, authentication, row-level security, and database functions." },
  { icon: Activity, layer: "Data & validation", name: "TanStack Query + Zod", detail: "Cached queries, data refresh, and structured input validation." },
  { icon: QrCode, layer: "QR & visualization", name: "html5-qrcode · qrcode.react · Recharts", detail: "Camera decoding, QR display, and dashboard charts." },
  { icon: Cpu, layer: "Build & hosting", name: "Vite + Cloudflare Workers target", detail: "Web bundling and a JavaScript edge runtime; database logic uses SQL / PL/pgSQL." },
  { icon: CheckCircle2, layer: "Quality assurance", name: "Vitest + Testing Library + Playwright", detail: "Unit and regression tests, browser checks, and scripted access-flow verification." },
];

function Section({ id, number, title, subtitle, children }: { id: string; number: string; title: string; subtitle: string; children: ReactNode }) {
  return <section id={id} className="showcase-section scroll-mt-24 border-t py-12 sm:py-16">
    <div className="mb-8 flex items-start gap-4">
      <span className="pt-1 font-mono text-sm text-primary">{number}</span>
      <div><h2 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h2><p className="mt-2 max-w-2xl text-muted-foreground">{subtitle}</p></div>
    </div>{children}
  </section>;
}

function Showcase() {
  return <div className="showcase-page min-h-screen bg-background">
    <header className="no-print sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <Link to="/" aria-label="SmartLock home"><Logo /></Link>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => window.print()}><Printer /> <span className="hidden sm:inline">Print / Save PDF</span><span className="sm:hidden">Print</span></Button>
          <Button asChild><Link to="/app">Open app <ExternalLink /></Link></Button>
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-7xl px-4 sm:px-8">
      <section className="showcase-cover relative overflow-hidden py-12 sm:py-16">
        <p className="flex items-center gap-2 font-mono text-xs uppercase text-primary"><span className="h-2 w-2 rounded-full bg-success" /> Academic project showcase</p>
        <h1 className="mt-6 font-display text-6xl font-semibold sm:text-7xl">SmartLock<span className="text-primary">.</span></h1>
        <p className="mt-4 max-w-3xl font-display text-2xl leading-snug sm:text-3xl">QR-based access control<br className="hidden sm:block" /> & resident management</p>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">A web application that connects residents, guests, security personnel, and property administrators through verified digital passes and traceable entry records.</p>
        <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t pt-5 text-sm">
          <span><span className="text-muted-foreground">Presented by</span><br /><strong className="font-medium">The Developers</strong></span>
          <span><span className="text-muted-foreground">Project domain</span><br /><strong className="font-medium">Residential access management</strong></span>
          <span><span className="text-muted-foreground">Platform</span><br /><strong className="font-medium">Web · desktop & mobile</strong></span>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-4 no-print"><Button variant="outline" asChild><a href="#overview">Explore the project <ArrowDown /></a></Button><Button variant="outline" asChild><Link to="/workflows"><Users />User role workflows <ArrowRight /></Link></Button><p className="text-xs text-muted-foreground">For a PDF, choose “Save as PDF” in the print dialog.</p></div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-14">
        <aside className="no-print hidden lg:block"><nav aria-label="Showcase contents" className="sticky top-24 border-t pt-5">
          <p className="mb-4 font-mono text-xs uppercase text-muted-foreground">Project contents</p>
          {chapters.map(([id, title], i) => <Button key={id} variant="ghost" asChild className="mb-1 h-auto w-full justify-start gap-3 whitespace-normal px-2 py-2.5 text-left text-xs"><a href={`#${id}`}><span className="font-mono text-primary">0{i + 1}</span>{title}</a></Button>)}
        </nav></aside>

        <div className="min-w-0">
          <Section id="overview" number="01" title="The project, at a glance" subtitle="Replace physical-key dependency and paper guest lists with permission-aware digital access.">
            <div className="grid gap-8 md:grid-cols-2">
              <div><h3 className="text-lg font-semibold">The problem</h3><p className="mt-3 leading-relaxed text-muted-foreground">Physical keys and cards can be lost or shared. Paper visitor lists make it difficult to check validity, coordinate group entry, and review who entered a building.</p></div>
              <div><h3 className="text-lg font-semibold">The proposed solution</h3><p className="mt-3 leading-relaxed text-muted-foreground">Use QR credentials with defined permissions and validity. Verify every scan centrally, record the decision, and send an unlock command only when an eligible controller is connected.</p></div>
            </div>
            <div className="mt-8 border-l-4 border-primary bg-accent/40 px-6 py-5"><p className="text-sm font-semibold text-primary">Project objective</p><p className="mt-2 text-lg leading-relaxed">Make residential entry easier to manage without allowing the interface to override access rules.</p></div>
          </Section>

          <Section id="features" number="02" title="One system. Four user roles." subtitle="Each person sees the tools and records appropriate to their responsibilities.">
            <div className="mb-10 grid gap-6 sm:grid-cols-2">
              {[
                ["Super administrator", "Initial system setup and oversight across properties."],
                ["Property administrator", "Residents, units, entrances, staff, credentials, messages, and group passes."],
                ["Security guard", "Entrance scanning, group-member check-in, device visibility, and property access monitoring."],
                ["Resident", "Personal QR pass, visitor passes, owned group-pass details, notifications, and personal entry history."],
              ].map(([name, description]) => <div key={name} className="border-b pb-4"><h3 className="flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-primary" />{name}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p></div>)}
            </div>
            <h3 className="mb-5 text-xl font-semibold">Implemented capabilities</h3>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{features.map(({ icon: Icon, title, text }) => <article key={title} className="rounded-lg border bg-card p-5"><Icon className="mb-4 h-6 w-6 text-primary" /><h4 className="font-semibold">{title}</h4><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></article>)}</div>
          </Section>

          <Section id="workflow" number="03" title="From invitation to entry" subtitle="A QR code identifies a credential. The access rules determine the outcome.">
            <ol className="grid gap-6 sm:grid-cols-2">{[
              ["Assign", "An administrator assigns the resident to a building and unit, then issues a credential with a validity period."],
              ["Present", "The resident opens a rotating QR code. Visitors and groups receive their own time-limited passes."],
              ["Verify", "Security scans the code. The system checks credential status, time window, property, entrance, and use limits."],
              ["Record & respond", "The decision is logged. A registered controller may receive an unlock command; otherwise the app reports simulation or no device."],
            ].map(([title, text], i) => <li key={title} className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-primary">{i + 1}</span><div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></div></li>)}</ol>
            <figure className="mt-10 flex flex-col items-center gap-6 border-y py-7 sm:flex-row">
              <div className="showcase-qr shrink-0 p-3"><QRCodeSVG value="SMARTLOCK-SHOWCASE-NOT-AN-ACCESS-PASS" size={112} /></div>
              <figcaption><p className="font-semibold">Credential lifetime ≠ QR lifetime</p><p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">A resident credential can last a month or a year while its displayed QR code refreshes every minute. Short-lived scan tokens reduce the usefulness of old screenshots; they do not make a current code impossible to share.</p><p className="mt-2 font-mono text-xs text-muted-foreground">Illustrative QR only — not an access pass.</p></figcaption>
            </figure>
          </Section>

          <Section id="technology" number="04" title="The technology behind SmartLock" subtitle="A typed web interface, managed cloud services, and relational access-control logic.">
            <div className="divide-y">{stack.map(({ icon: Icon, layer, name, detail }) => <div key={layer} className="grid gap-3 py-5 sm:grid-cols-[180px_minmax(0,1fr)]"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="h-4 w-4 shrink-0 text-primary" />{layer}</div><div><h3 className="font-semibold">{name}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{detail}</p></div></div>)}</div>
            <p className="mt-6 border-l-2 border-primary pl-4 text-sm leading-relaxed text-muted-foreground"><strong className="text-foreground">Language choice:</strong> TypeScript / JavaScript powers the interface, routing, QR scanning, and application logic; SQL / PL/pgSQL implements the trusted access rules, credential verification, and entry records; HTML and CSS with Tailwind provide the responsive page structure and visual design.</p>
          </Section>

          <Section id="architecture" number="05" title="Clear boundaries. Central decisions." subtitle="The browser handles interaction; trusted functions enforce access.">
            <ol className="grid gap-3 sm:grid-cols-3">{[
              { icon: Monitor, label: "Client", name: "Web application", text: "React screens · camera · QR display · authenticated requests" },
              { icon: ShieldCheck, label: "Trusted services", name: "Cloud & access rules", text: "Authentication · server functions · database verification" },
              { icon: Database, label: "Records & devices", name: "PostgreSQL + controllers", text: "Memberships · passes · entry events · unlock commands" },
            ].map(({ icon: Icon, label, name, text }) => <li key={label} className="border-l-2 border-primary py-3 pl-4"><Icon className="mb-3 h-6 w-6 text-primary" /><p className="font-mono text-xs uppercase text-muted-foreground">{label}</p><h3 className="mt-2 font-semibold">{name}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></li>)}</ol>
            <div className="mt-9 grid gap-8 md:grid-cols-2"><div><h3 className="font-semibold">Core data model</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Profiles and memberships connect people to properties and units. Credentials, visitor passes, and group passes define entry rights. Access points, devices, commands, and access events connect decisions to entrances and their history.</p></div><div><h3 className="font-semibold">Controller integration</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Controllers authenticate with a device ID and key. They send heartbeats, poll for commands, and acknowledge outcomes. The system distinguishes an access decision from a physical door’s response.</p></div></div>
          </Section>

          <Section id="security" number="06" title="Security is enforced, not assumed" subtitle="Restrictions remain effective even if someone bypasses a screen.">
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">{[
              [Fingerprint, "Authenticated identities", "Account sessions identify callers. A new account still needs the correct property assignment before it can open doors."],
              [ShieldCheck, "Property-scoped permissions", "Row-level rules restrict data visibility. Property roles are separate from the protected global super-administrator role."],
              [KeyRound, "Hashed tokens", "Access records store token hashes rather than raw token values. Resident scan tokens are short-lived and linked to a credential."],
              [LockKeyhole, "Trusted verification", "SECURITY DEFINER database functions perform explicit role, validity, entrance, and credential checks before granting access."],
              [UsersRound, "Reuse protection", "Single-use visitors are consumed atomically. Group members are checked in individually, with capacity and expiration enforced."],
              [ScrollText, "Traceable decisions", "Append-only access events retain allowed and denied attempts. Credential revocation and administrative changes are auditable."],
            ].map(([IconValue, title, text]) => {
              const Icon = IconValue as typeof ShieldCheck;
              return <div key={title as string}><Icon className="mb-3 h-5 w-5 text-success" /><h3 className="font-semibold">{title as string}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text as string}</p></div>;
            })}</div>
          </Section>

          <Section id="demo" number="07" title="A practical classroom demonstration" subtitle="Show the full journey, including a denied attempt—not just a successful scan.">
            <ol className="space-y-5">{[
              ["Administrator setup", "Show the building, units, and entrance. Open a resident record and demonstrate issuing a timed pass or sending a message."],
              ["Resident experience", "Sign in as an assigned resident, open My Access Pass, and show its refresh countdown and credential expiry."],
              ["Entrance verification", "Use a guard or administrator account to scan the current resident QR code. Show the decision and any device/simulation result."],
              ["Visitors & groups", "Create a visitor pass and a group pass with named members. Check in a group member and show their recorded entry."],
              ["Denied entry & audit", "Attempt to reuse a checked-in group member or use an expired/revoked pass. Review the resulting access history."],
            ].map(([title, text], i) => <li key={title} className="grid gap-2 border-b pb-5 sm:grid-cols-[32px_minmax(0,1fr)]"><span className="font-mono text-sm text-primary">0{i + 1}</span><div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></div></li>)}</ol>
            <p className="mt-6 text-sm text-muted-foreground"><strong className="text-foreground">Demo prerequisites:</strong> assigned administrator and resident accounts, a configured entrance, internet access, and camera permission. A second phone makes showing and scanning the QR easier. No real lock is required for simulation.</p>
            <div className="no-print mt-6"><Button asChild><Link to="/app">Go to the live application <ArrowRight /></Link></Button></div>
          </Section>

          <Section id="evaluation" number="08" title="What is delivered—and what comes next" subtitle="A working software project with explicit integration boundaries, not a claim of production certification.">
            <div className="grid gap-8 md:grid-cols-2"><div><h3 className="flex items-center gap-2 text-lg font-semibold"><CheckCircle2 className="h-5 w-5 text-success" /> Delivered software</h3><ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-relaxed text-muted-foreground"><li>Role-aware resident, guard, and administrator workflows.</li><li>Resident, visitor, and group access with centralized verification and entry records.</li><li>Automated tests for sessions, camera lifecycle, expiry handling, and access flows.</li><li>Browser checks for QR display, camera decoding with simulated input, and granted/denied decisions.</li></ul></div><div><h3 className="flex items-center gap-2 text-lg font-semibold"><Cpu className="h-5 w-5 text-warning" /> Current limitations</h3><ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-relaxed text-muted-foreground"><li>Real unlocking requires registered, connected hardware; simulation does not operate a lock.</li><li>Resident messages are in-app; SMS and external message delivery are not implemented.</li><li>Access verification relies on connectivity; offline entry is not implemented.</li><li>Physical-device, real-camera, load, and independent security validation remain necessary before real-world deployment.</li></ul></div></div>
            <div className="mt-10 border-t pt-7"><h3 className="text-lg font-semibold">Future development</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Hardware field trials, external notification delivery, automatic offline-device alerts, accessibility review, and measured performance testing. These are next steps, not delivered features.</p></div>
            <div className="mt-10 border-l-4 border-success pl-6"><h3 className="text-2xl font-semibold">The takeaway</h3><p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">SmartLock demonstrates how identity, time-limited credentials, property permissions, and audit records can work together to make residential access more accountable.</p></div>
          </Section>
        </div>
      </div>
    </main>
    <footer className="border-t"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-7 text-sm sm:px-8"><span className="text-muted-foreground">SmartLock · Project showcase · The Developers</span><Button variant="link" asChild className="no-print"><Link to="/about">About the app <ArrowRight /></Link></Button></div></footer>
  </div>;
}
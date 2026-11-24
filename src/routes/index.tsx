import { createFileRoute, Link } from "@tanstack/react-router";
import { QrCode, Users, Ticket, Activity, ScrollText, ShieldCheck, KeyRound, Lock, Cpu, CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SmartLock — Smarter Access. Stronger Security." },
      { name: "description", content: "QR-based smart access control, visitor passes and resident management for condominiums, apartments and gated communities." },
      { property: "og:title", content: "SmartLock — Smarter Access. Stronger Security." },
      { property: "og:description", content: "Secure QR-based access control and resident management for residential communities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: QrCode, title: "Rotating QR access", text: "Resident passes refresh every minute and are verified server-side. A screenshot stops working on its own." },
  { icon: Users, title: "Resident management", text: "Invite residents, assign units and entrances, suspend accounts and reissue lost credentials in seconds." },
  { icon: Ticket, title: "Visitor passes", text: "Time-boxed single-use or reusable passes, limited to the entrances you choose." },
  { icon: Activity, title: "Live access monitor", text: "Every scan streams to the security desk in real time with a clear granted or denied decision." },
  { icon: ScrollText, title: "Tamper-resistant audit logs", text: "Access events and administrative changes are append-only and exportable for reviews." },
  { icon: Cpu, title: "Hardware-ready", text: "A dedicated, device-authenticated integration layer for door controllers — plus an honest simulation mode." },
];

const steps = [
  { n: "01", title: "Invite residents", text: "Administrators invite residents by email and assign them to a unit." },
  { n: "02", title: "Issue a credential", text: "Each resident receives a credential with an expiry date, shown as a rotating QR code." },
  { n: "03", title: "Scan at the entrance", text: "A guard or scanner reads the QR. The server checks status, expiry and entrance permissions." },
  { n: "04", title: "Decide and record", text: "Access is granted or denied, the event is logged and an unlock command is issued if a lock is connected." },
];

const faqs = [
  { q: "What is inside the QR code?", a: "Only a random, short-lived token. No names, passwords or permissions are encoded. The server stores a hash of the token and makes every decision." },
  { q: "What happens if someone screenshots a resident's pass?", a: "Resident codes rotate and expire within two minutes, and credentials can be revoked instantly by an administrator or reported lost by the resident." },
  { q: "Does SmartLock unlock doors?", a: "SmartLock issues time-limited unlock commands to registered, authenticated door controllers. Without a controller it clearly reports that no lock is connected, or runs in labeled simulation mode." },
  { q: "Can visitors reuse a single-use pass?", a: "No. A single-use pass is consumed atomically on the first successful scan, so even simultaneous scans cannot reuse it." },
  { q: "Who can see access history?", a: "Residents see only their own history. Guards and administrators see events for the properties they are assigned to." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how" className="hover:text-foreground">How it works</a>
            <a href="#security" className="hover:text-foreground">Security</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
            <Link to="/about" className="hover:text-foreground">About the app</Link>
            <Link to="/showcase" className="hover:text-foreground">Project showcase</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild><Link to="/login">Sign in</Link></Button>
            <Button asChild><Link to="/login" search={{ mode: "signup" }}>Get Started</Link></Button>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-16 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
        <div className="flex flex-col justify-center">
          <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Access control for residential communities
          </span>
          <h1 className="font-display text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl">
            Smarter Access.<br /><span className="text-primary">Stronger Security.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">
            SmartLock gives condominiums, apartment buildings, dormitories and gated subdivisions secure QR-based entry, visitor passes and a complete audit trail — verified on the server, every time.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild><Link to="/login" search={{ mode: "signup" }}>Get Started <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
            <Button size="lg" variant="outline" asChild><a href="#features">Explore Features</a></Button>
          </div>
        </div>
        <DashboardPreview />
      </section>

      <section id="features" className="border-t bg-card py-20">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold">Everything the security desk needs</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">One platform for residents, visitors, guards and administrators.</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="rounded-xl border bg-background p-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary"><f.icon className="h-5 w-5" /></div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="py-20">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold">How it works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {steps.map((s) => (
              <div key={s.n}>
                <div className="font-mono text-sm text-primary">{s.n}</div>
                <h3 className="mt-2 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="security" className="bg-sidebar py-20 text-sidebar-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-semibold text-sidebar-accent-foreground">Security by design, not by decoration</h2>
            <p className="mt-4 text-sidebar-foreground/80">The scanner never decides on its own. Every code is checked by the server against status, expiry, property and entrance rules before access is granted.</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {[
              [KeyRound, "Only token hashes stored"],
              [Lock, "Row-level permissions per property"],
              [ShieldCheck, "Atomic single-use passes"],
              [ScrollText, "Append-only access records"],
            ].map(([I, t]) => {
              const Icon = I as typeof Lock;
              return (
                <li key={t as string} className="rounded-lg border border-sidebar-border bg-sidebar-accent p-4">
                  <Icon className="mb-2 h-5 w-5 text-sidebar-primary" />
                  <span className="text-sm font-medium text-sidebar-accent-foreground">{t as string}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section id="faq" className="py-20">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="font-display text-3xl font-semibold">Frequently asked questions</h2>
          <Accordion type="single" collapsible className="mt-8">
            {faqs.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-2 text-sm text-muted-foreground">Contact: hello@your-domain.example · +00 000 000 0000</p>
          </div>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <a href="#" className="hover:text-foreground">Privacy Policy</a>
            <a href="#" className="hover:text-foreground">Terms of Service</a>
            <span>© {new Date().getFullYear()} SmartLock</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function DashboardPreview() {
  const rows = [
    { n: "Resident · Unit 12B", d: "Main Gate", ok: true },
    { n: "Visitor · J. Santos", d: "Lobby", ok: true },
    { n: "Unknown credential", d: "Parking", ok: false },
    { n: "Resident · Unit 4A", d: "Main Gate", ok: true },
  ];
  return (
    <div className="relative">
      <div className="overflow-hidden rounded-2xl border bg-card shadow-xl">
        <div className="flex">
          <div className="hidden w-36 shrink-0 flex-col gap-2 bg-sidebar p-4 sm:flex">
            <div className="mb-3 h-5 w-20 rounded bg-sidebar-primary/70" />
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`h-3 rounded ${i === 0 ? "bg-sidebar-accent-foreground/60" : "bg-sidebar-foreground/20"}`} />)}
          </div>
          <div className="flex-1 p-5">
            <div className="grid grid-cols-3 gap-3">
              {[["Today", "248"], ["Granted", "241"], ["Denied", "7"]].map(([l, v]) => (
                <div key={l} className="rounded-lg border p-3">
                  <div className="text-[11px] text-muted-foreground">{l}</div>
                  <div className="font-display text-xl font-semibold">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex h-24 items-end gap-1.5 rounded-lg border p-3">
              {[30, 45, 38, 60, 72, 55, 80, 66, 90, 74, 58, 40].map((h, i) => <div key={i} className="flex-1 rounded-sm bg-primary/80" style={{ height: `${h}%` }} />)}
            </div>
            <div className="mt-4 space-y-2">
              {rows.map((r) => (
                <div key={r.n} className="flex items-center justify-between rounded-md border px-3 py-2 text-xs">
                  <span className="flex items-center gap-2">
                    {r.ok ? <CheckCircle2 className="h-3.5 w-3.5 text-success" /> : <XCircle className="h-3.5 w-3.5 text-destructive" />}
                    {r.n}
                  </span>
                  <span className="text-muted-foreground">{r.d}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">Illustrative preview — your dashboard shows your own data.</p>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { QrCode, ScanLine, Ticket, UsersRound, ShieldCheck, ScrollText, Cpu, Bell, ArrowRight } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [
    { title: "About SmartLock — QR access control for residential buildings" },
    { name: "description", content: "What SmartLock is, its features, how it works, and how it keeps residents and visitors safe." },
    { property: "og:title", content: "About SmartLock" },
    { property: "og:description", content: "QR-based resident, visitor and group access for residential buildings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: About,
});

const features = [
  { icon: QrCode, t: "Resident QR passes", d: "Each resident gets a personal pass whose code changes every minute, so screenshots can't be reused." },
  { icon: ScanLine, t: "Entrance scanner", d: "Guards scan codes with a phone or tablet camera and see a clear granted or denied result." },
  { icon: Ticket, t: "Visitor passes", d: "Residents create time-limited passes for guests — single use or reusable within a window." },
  { icon: UsersRound, t: "Group passes", d: "One responsible person brings a group; security checks in each named member, once." },
  { icon: ScrollText, t: "Access logs", d: "Every attempt is recorded permanently with who, where, when and why." },
  { icon: Cpu, t: "Door devices", d: "Connect door controllers, or use simulation mode while testing." },
  { icon: Bell, t: "Notifications", d: "Residents and admins get in-app notices about passes and account changes." },
  { icon: ShieldCheck, t: "Role-based access", d: "Admins, guards and residents each see only what they are allowed to." },
];
const steps = [
  ["Set up", "An administrator adds the building, its units and entrances."],
  ["Invite", "Residents and guards are invited and given a pass."],
  ["Show", "Residents open their pass; guests receive a visitor or group pass."],
  ["Scan", "Security scans the code; the system checks it and records the entry."],
];
const benefits = ["No physical keys or cards to lose", "Lost phone? The pass is switched off instantly", "Guests get in without waiting for the resident", "A complete, tamper-proof entry history"];

function About() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b"><div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/"><Logo /></Link>
        <nav className="hidden gap-6 text-sm text-muted-foreground sm:flex">
          <a href="#features" className="hover:text-foreground">Features</a><a href="#how" className="hover:text-foreground">How it works</a><a href="#benefits" className="hover:text-foreground">Benefits</a>
        </nav>
         <div className="flex items-center gap-2"><Button variant="outline" asChild><Link to="/showcase">Project showcase</Link></Button><Button asChild><Link to="/login">Sign in</Link></Button></div>
      </div></header>
      <section className="mx-auto max-w-4xl px-4 py-20 text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">About the app</p>
        <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Safe, simple entry for every resident and guest</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">SmartLock replaces keys and paper guest lists with secure QR passes. It helps residents get in quickly, lets guards verify everyone at the door, and keeps a full record of every entry.</p>
      </section>
      <section id="features" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-8 text-center font-display text-3xl font-bold">Main features</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => <div key={f.t} className="rounded-xl border bg-card p-5"><f.icon className="h-6 w-6 text-primary" /><h3 className="mt-3 font-semibold">{f.t}</h3><p className="mt-1 text-sm text-muted-foreground">{f.d}</p></div>)}
        </div>
      </section>
      <section id="how" className="bg-muted/40 py-16"><div className="mx-auto max-w-5xl px-4">
        <h2 className="mb-8 text-center font-display text-3xl font-bold">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-4">
          {steps.map(([t, d], i) => <li key={t} className="rounded-xl border bg-card p-5"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">{i + 1}</div><h3 className="mt-3 font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></li>)}
        </ol>
      </div></section>
      <section id="benefits" className="mx-auto max-w-4xl px-4 py-16">
        <h2 className="mb-6 text-center font-display text-3xl font-bold">Why buildings use it</h2>
        <ul className="grid gap-3 sm:grid-cols-2">{benefits.map((b) => <li key={b} className="flex items-center gap-2 rounded-lg border bg-card p-4"><ShieldCheck className="h-5 w-5 shrink-0 text-success" />{b}</li>)}</ul>
        <div className="mt-10 text-center"><Button size="lg" asChild><Link to="/login" search={{ mode: "signup" }}>Get started <ArrowRight className="ml-1 h-4 w-4" /></Link></Button></div>
      </section>
    </div>
  );
}

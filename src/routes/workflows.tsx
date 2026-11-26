import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowLeft, ArrowRight, Building2, CheckCircle2, Crown, DoorOpen, Home, Printer, ScanLine, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";
import { RoleWalkthrough } from "@/components/RoleWalkthrough";

export const Route = createFileRoute("/workflows")({
  head: () => pageHead("User Role Workflows", "Explore SmartLock workflows for Super Administrators, Property Administrators, Security Guards, and Residents, from property setup to verified entry."),
  component: Workflows,
});

const workflows = [
  {
    id: "super-administrator", title: "Super Administrator", icon: Crown, color: "text-primary", number: "01",
    scope: "System-wide oversight", purpose: "Establish the properties and people that make secure residential access possible.",
    steps: [
      ["Sign in & establish oversight", "During initial setup, the first eligible account claims Super Administrator. Subsequent sign-ins open the system overview.", "Overview"],
      ["Create a property", "Add the property's name, address, and time zone. Set up units and entrances for the building.", "Properties & Units"],
      ["Assign property personnel", "Invite property administrators and security guards to the appropriate property; review their membership access.", "Security Personnel"],
      ["Oversee property operations", "Switch properties to review residents, credentials, visitor and group passes, settings, and registered devices.", "Property switcher · Management pages"],
      ["Review & respond", "Review access history and reports, investigate denied entries, and suspend or restore eligible personnel memberships when needed.", "Access Logs · Reports & Analytics"],
    ],
    outcome: "Configured properties with accountable administration and traceable access records.",
    boundary: "Global oversight does not remove credential, validity, or entrance checks from access verification.",
  },
  {
    id: "property-administrator", title: "Property Administrator", icon: Building2, color: "text-success", number: "02",
    scope: "Assigned-property management", purpose: "Turn building assignments into valid passes and keep day-to-day access organized.",
    steps: [
      ["Sign in & select the property", "Open an assigned property's overview to review residents, entries, and current activity.", "Overview · Property switcher"],
      ["Prepare the building & residents", "Maintain units and entrances, invite residents, assign their units, and add security personnel.", "Properties & Units · Residents · Security Personnel"],
      ["Issue a resident pass", "Open a resident record, choose a duration such as one month or one year, and send the pass with an optional in-app message.", "Resident details · Send pass / message"],
      ["Arrange guest & group access", "Create time-limited passes. For a group, identify its resident host and representative, list members, and set capacity, entrance, and validity.", "Visitors & Passes · Group Passes"],
      ["Monitor & maintain access", "Review entry records and reports, send notifications, revoke or reissue credentials, and check door-device status.", "Access Logs · Reports · Residents · Doors & Devices"],
    ],
    outcome: "Residents and guests receive defined entry rights; the property retains a record of their use.",
    boundary: "Property management is limited to assigned properties. Creating new properties belongs to the Super Administrator.",
  },
  {
    id: "security-guard", title: "Security Guard", icon: ShieldCheck, color: "text-warning", number: "03",
    scope: "Entrance verification", purpose: "Check the presented pass and record entry without deciding access outside the system's rules.",
    steps: [
      ["Sign in & select an entrance", "Open the assigned property and choose the entrance where verification will take place.", "QR Scanner"],
      ["Read the presented QR", "Allow camera access and scan a resident or visitor QR, or enter its code manually. A group QR opens the group's details.", "QR Scanner · Group Pass details"],
      ["Receive the verification result", "The system checks permissions, credential status, validity, entrance restrictions, and applicable use limits. It returns granted or denied.", "Access result"],
      ["Handle individual or group entry", "For a group, review the representative and member list, then check in each arriving member separately. Already-entered members cannot be checked in again.", "Group Pass details · Check in"],
      ["Review the recorded outcome", "Review entry history and the live monitor. If eligible hardware is connected, an allowed scan may queue an unlock command; a simulation does not open a real door.", "Access Logs · Live Access Monitor · Doors & Devices"],
    ],
    outcome: "Each verification or member check-in produces a traceable decision at the entrance.",
    boundary: "Guards verify passes; they do not issue resident credentials or administer property memberships.",
  },
  {
    id: "resident", title: "Resident", icon: Home, color: "text-primary", number: "04",
    scope: "Personal & hosted-guest access", purpose: "Use a personal digital pass and coordinate visitors without managing the building.",
    steps: [
      ["Join the assigned property", "Accept the resident invitation and sign in. A property administrator assigns the building and unit and issues the credential.", "Invitation · Sign in"],
      ["Open the personal pass", "Open My Access Pass to see the credential expiry and current QR. The scan code refreshes every minute while the credential remains valid.", "My Access Pass"],
      ["Present the current QR", "Show the current code at the entrance for a guard to scan. The system, not the resident's screen, determines whether access is allowed.", "My Access Pass → Entrance scanner"],
      ["Coordinate visitors & groups", "Create visitor passes within the property's rules. For an administrator-created group linked to the resident, review details and manage unentered members within its capacity and validity.", "Visitors & Passes · Group Passes"],
      ["Stay informed & manage the pass", "Read in-app pass messages, check personal entry history, and report a lost pass. A property administrator handles credential reissue.", "Notifications · Access Logs · My Access Pass"],
    ],
    outcome: "A current personal QR, time-limited guest access, and visibility into personal entry records.",
    boundary: "Residents cannot grant entry by checking in group members; entrance verification remains a staff responsibility.",
  },
] as const;

function Workflows() {
  return <div className="showcase-page min-h-screen bg-background">
    <header className="no-print border-b bg-background">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Link to="/showcase" aria-label="SmartLock project showcase"><Logo /></Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild><Link to="/showcase"><ArrowLeft /> <span>Project Showcase</span></Link></Button>
          <Button variant="outline" onClick={() => window.print()}><Printer /><span className="hidden sm:inline">Print / Save PDF</span><span className="sm:hidden">Print</span></Button>
        </div>
      </div>
    </header>
    <main className="mx-auto max-w-7xl px-4 sm:px-8">
      <section className="showcase-cover py-10 sm:py-14">
        <p className="font-mono text-xs uppercase text-primary">SmartLock / Role workflows</p>
        <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-tight sm:text-5xl">Four roles.<br />One connected access system.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">Follow each role from the public welcome page through sign-in, their own workspace, and the result of a typical task.</p>
        <p className="mt-5 text-sm text-muted-foreground">Project presentation · John Michael Hoban</p>
        <nav aria-label="Role workflows" className="no-print mt-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {workflows.map(({ id, title, icon: Icon, color, number }) => <Button key={id} variant="outline" asChild className="h-auto justify-between gap-3 whitespace-normal py-4 text-left"><a href={`#${id}`}><span className="flex items-center gap-3"><Icon className={`h-5 w-5 shrink-0 ${color}`} /><span>{title}</span></span><ArrowDown className="h-4 w-4 shrink-0" /><span className="sr-only">Workflow {number}</span></a></Button>)}
        </nav>
      </section>

      <section aria-labelledby="handoff-title" className="border-t py-8">
        <h2 id="handoff-title" className="text-lg font-semibold">The handoff between roles</h2>
        <ol className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[[Crown, "Establish", "Super Administrator sets up the property."], [Building2, "Assign", "Property Administrator issues access rights."], [Home, "Present", "Resident or guest presents a pass."], [ScanLine, "Verify", "Security Guard scans; the system decides."]].map(([IconValue, title, text]) => {
            const Icon = IconValue as typeof Crown;
            return <li key={title as string} className="flex gap-3 border-l-2 border-primary pl-4"><Icon className="mt-1 h-5 w-5 shrink-0 text-primary" /><div><h3 className="font-semibold">{title as string}</h3><p className="mt-1 text-sm text-muted-foreground">{text as string}</p></div></li>;
          })}
        </ol>
      </section>

      {workflows.map(({ id, title, icon: Icon, color, number, scope, purpose, steps, outcome, boundary }) => <section key={id} id={id} className="showcase-section scroll-mt-6 border-t py-10 sm:py-14">
        <h2 className="mb-6 flex items-center gap-3 text-3xl font-semibold"><Icon className={`h-7 w-7 shrink-0 ${color}`} />{title}</h2>
        <RoleWalkthrough roleId={id} roleName={title} />
        <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16">
          <div>
            <p className={`flex items-center gap-3 font-mono text-xs uppercase ${color}`}><Icon className="h-6 w-6" />Role {number}</p>
            <h3 className="mt-4 text-2xl font-semibold">Responsibilities & access</h3>
            <p className={`mt-3 text-sm font-medium ${color}`}>{scope}</p>
            <p className="mt-4 leading-relaxed text-muted-foreground">{purpose}</p>
          </div>
          <div>
            <ol aria-label={`${title} workflow`}>
              {steps.map(([name, description, screen], i) => <li key={name} className="relative flex gap-4 pb-7 last:pb-0">
                {i < steps.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-5 top-10 border-l" />}
                <span className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-background font-mono text-sm ${color}`}>{i + 1}</span>
                <div className="min-w-0 pt-1"><h3 className="text-lg font-semibold">{name}</h3><p className="mt-2 leading-relaxed text-muted-foreground">{description}</p><p className="mt-3 flex items-start gap-2 text-xs font-medium"><ArrowRight className={`h-4 w-4 shrink-0 ${color}`} /><span>{screen}</span></p></div>
              </li>)}
            </ol>
            <div className="mt-8 border-y py-5"><h3 className="flex items-center gap-2 text-sm font-semibold"><CheckCircle2 className="h-5 w-5 text-success" />Workflow outcome</h3><p className="mt-2 text-sm leading-relaxed">{outcome}</p></div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground"><strong className="text-foreground">Access boundary: </strong>{boundary}</p>
          </div>
        </div>
      </section>)}

      <section className="border-t py-10">
        <h2 className="flex items-center gap-3 text-2xl font-semibold"><DoorOpen className="h-6 w-6 text-success" />One decision, checked centrally</h2>
        <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">Every entry depends on identity, property permissions, pass validity, entrance rules, and use limits. An allowed decision is recorded separately from the physical door's response. Real unlocking requires a registered, connected controller; offline entry is not implemented.</p>
        <div className="no-print mt-6"><Button asChild><Link to="/app">Open SmartLock <ArrowRight /></Link></Button></div>
      </section>
    </main>
    <footer className="border-t"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm sm:px-8"><p className="text-muted-foreground">SmartLock · User role workflows · John Michael Hoban</p><Button variant="link" asChild className="no-print"><Link to="/showcase"><Users />Project Showcase</Link></Button></div></footer>
  </div>;
}
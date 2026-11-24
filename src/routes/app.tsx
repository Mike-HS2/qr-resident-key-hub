import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, Activity, ScanLine, ScrollText, Users, Ticket, Cpu, Building2, ShieldCheck, Bell, BarChart3,
   Settings, UserCircle, LifeBuoy, LogOut, Menu, QrCode, Loader2, UsersRound, Presentation,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, ROLE_LABEL, type Role } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { SetupGate } from "@/components/app/SetupGate";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app")({
  ssr: false,
  head: () => ({ meta: [{ title: "SmartLock Console" }, { name: "robots", content: "noindex" }] }),
  component: AppLayout,
});

type Item = { to: string; label: string; icon: typeof Menu; roles: Role[] };
const ALL: Role[] = ["super_admin", "property_admin", "security_guard", "resident"];
const ADMIN: Role[] = ["super_admin", "property_admin"];
const STAFF: Role[] = [...ADMIN, "security_guard"];

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: "Main",
    items: [
      { to: "/app", label: "Overview", icon: LayoutDashboard, roles: ALL },
      { to: "/app/my-pass", label: "My Access Pass", icon: QrCode, roles: ["resident"] },
      { to: "/app/monitor", label: "Live Access Monitor", icon: Activity, roles: STAFF },
      { to: "/app/scanner", label: "QR Scanner", icon: ScanLine, roles: STAFF },
      { to: "/app/logs", label: "Access Logs", icon: ScrollText, roles: ALL },
      { to: "/app/residents", label: "Residents", icon: Users, roles: ADMIN },
      { to: "/app/visitors", label: "Visitors & Passes", icon: Ticket, roles: ALL },
      { to: "/app/group-passes", label: "Group Passes", icon: UsersRound, roles: ALL },
      { to: "/app/devices", label: "Doors & Devices", icon: Cpu, roles: STAFF },
    ],
  },
  {
    title: "Management",
    items: [
      { to: "/app/properties", label: "Properties & Units", icon: Building2, roles: ADMIN },
      { to: "/app/personnel", label: "Security Personnel", icon: ShieldCheck, roles: ADMIN },
      { to: "/app/notifications", label: "Notifications", icon: Bell, roles: ALL },
      { to: "/app/reports", label: "Reports & Analytics", icon: BarChart3, roles: ADMIN },
    ],
  },
  {
    title: "System",
    items: [
      { to: "/app/settings", label: "Settings", icon: Settings, roles: ADMIN },
      { to: "/app/profile", label: "My Profile", icon: UserCircle, roles: ALL },
      { to: "/app/help", label: "Help & Support", icon: LifeBuoy, roles: ALL },
      { to: "/showcase", label: "Project Showcase", icon: Presentation, roles: ALL },
    ],
  },
];

function AppLayout() {
  const auth = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!auth.loading && !auth.session) navigate({ to: "/login" });
  }, [auth.loading, auth.session, navigate]);

  if (auth.error) return <div className="flex min-h-screen flex-col items-center justify-center gap-4"><p role="alert">{auth.error}</p><Button onClick={() => auth.refresh()}>Try again</Button></div>;

  if (auth.loading || !auth.session)
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  if (!auth.role || (auth.ctx?.account_status !== "active" && !auth.ctx?.is_super_admin)) return <SetupGate />;

  return <Shell />;
}

function Nav({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const { propertyRole, role } = useAuth();
  const r = propertyRole ?? role;
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useAuth();
  const { data: unread } = useQuery({
    queryKey: ["unread", user?.id],
    queryFn: async () => {
      const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
      return count ?? 0;
    },
    refetchInterval: 30000,
  });
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {SECTIONS.map((s) => {
        const items = s.items.filter((i) => r && i.roles.includes(r));
        if (!items.length) return null;
        return (
          <div key={s.title}>
            <div className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/45">{s.title}</div>
            <ul className="space-y-0.5">
              {items.map((i) => {
                const active = i.to === "/app" ? path === "/app" || path === "/app/" : path.startsWith(i.to);
                return (
                  <li key={i.to}>
                    <Link
                      to={i.to as "/app"}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                        active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      )}
                    >
                      <i.icon className="h-4 w-4" />
                      <span className="flex-1">{i.label}</span>
                      {i.to === "/app/notifications" && !!unread && (
                        <span className="rounded-full bg-destructive px-1.5 text-[10px] font-semibold text-destructive-foreground">{unread}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function SidebarInner({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <Logo textClassName="text-sidebar-accent-foreground" />
      </div>
      <Nav onNavigate={onNavigate} />
      <div className="border-t border-sidebar-border p-3">
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            navigate({ to: "/login" });
          }}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );
}

function Shell() {
  const { properties, activePropertyId, setActivePropertyId, propertyRole, role, user } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 lg:block"><SidebarInner /></aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 border-0 p-0"><SidebarInner onNavigate={() => setOpen(false)} /></SheetContent>
          </Sheet>
          {properties.length > 0 && (
            <Select value={activePropertyId ?? ""} onValueChange={setActivePropertyId}>
              <SelectTrigger className="h-9 w-[200px] sm:w-[260px]"><SelectValue placeholder="Select property" /></SelectTrigger>
              <SelectContent>{properties.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          )}
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-medium leading-tight">{user?.user_metadata?.["full_name"] || user?.email}</div>
              <div className="text-xs text-muted-foreground">{propertyRole ?? role ? ROLE_LABEL[propertyRole ?? role ?? "resident"] : ""}</div>
            </div>
            <Link to="/app/profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-accent font-semibold text-primary">
              {(user?.email ?? "?").charAt(0).toUpperCase()}
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

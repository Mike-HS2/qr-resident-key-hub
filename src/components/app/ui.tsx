import type { ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth, type Role } from "@/lib/auth";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-semibold">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, tone = "default", hint }: { label: string; value: ReactNode; icon: LucideIcon; tone?: "default" | "success" | "danger" | "warning"; hint?: string }) {
  const toneCls = { default: "bg-accent text-primary", success: "bg-success/12 text-success", danger: "bg-destructive/10 text-destructive", warning: "bg-warning/15 text-warning-foreground" }[tone];
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", toneCls)}><Icon className="h-4 w-4" /></span>
      </div>
      <div className="mt-2 font-display text-2xl font-semibold">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

const TONES: Record<string, string> = {
  granted: "bg-success/12 text-success border-success/25",
  active: "bg-success/12 text-success border-success/25",
  authorized: "bg-success/12 text-success border-success/25",
  acknowledged: "bg-success/12 text-success border-success/25",
  online: "bg-success/12 text-success border-success/25",
  enabled: "bg-success/12 text-success border-success/25",
  denied: "bg-destructive/10 text-destructive border-destructive/25",
  revoked: "bg-destructive/10 text-destructive border-destructive/25",
  failed: "bg-destructive/10 text-destructive border-destructive/25",
  suspended: "bg-destructive/10 text-destructive border-destructive/25",
  lost: "bg-destructive/10 text-destructive border-destructive/25",
  pending: "bg-warning/15 text-warning-foreground border-warning/30",
  timeout: "bg-warning/15 text-warning-foreground border-warning/30",
  scheduled: "bg-accent text-accent-foreground border-primary/20",
  simulated: "bg-accent text-accent-foreground border-primary/20",
  sent: "bg-accent text-accent-foreground border-primary/20",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize", TONES[status] ?? "bg-muted text-muted-foreground border-border")}>
      {label ?? status.replace(/_/g, " ")}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary"><Icon className="h-6 w-6" /></div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </div>
  );
}

export function Card({ title, children, className, actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <div className={cn("rounded-xl border bg-card", className)}>
      {title && (
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-semibold">{title}</h3>
          {actions}
        </div>
      )}
      <div className="p-4">{children}</div>
    </div>
  );
}

/** UI gate only — the database enforces the same rules. */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { propertyRole, role, loading } = useAuth();
  if (loading) return <Loading />;
  const r = propertyRole ?? role;
  if (!r || !roles.includes(r)) return <Navigate to="/unauthorized" />;
  return <>{children}</>;
}

export function NeedProperty({ children }: { children: ReactNode }) {
  const { activeProperty } = useAuth();
  if (!activeProperty) return <EmptyStateNoProperty />;
  return <>{children}</>;
}

import { Building2 } from "lucide-react";
function EmptyStateNoProperty() {
  return <EmptyState icon={Building2} title="No property yet" text="Create a property under Properties & Units to get started." />;
}

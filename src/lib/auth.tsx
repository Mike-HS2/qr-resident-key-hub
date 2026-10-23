import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "super_admin" | "property_admin" | "security_guard" | "resident";
export type Membership = { property_id: string; property_name: string; timezone: string; role: Role };
type Ctx = { is_super_admin: boolean; account_status: string | null; memberships: Membership[] };

type AuthValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  ctx: Ctx | null;
  refresh: () => Promise<void>;
  /** highest role across properties */
  role: Role | null;
  properties: { id: string; name: string; timezone: string }[];
  activePropertyId: string | null;
  setActivePropertyId: (id: string) => void;
  activeProperty: { id: string; name: string; timezone: string } | null;
  /** role at the active property */
  propertyRole: Role | null;
};

const AuthContext = createContext<AuthValue | null>(null);
const RANK: Role[] = ["resident", "security_guard", "property_admin", "super_admin"];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [ctx, setCtx] = useState<Ctx | null>(null);
  const [allProps, setAllProps] = useState<{ id: string; name: string; timezone: string }[]>([]);
  const [activePropertyId, setActive] = useState<string | null>(null);

  const loadCtx = useCallback(async (s: Session | null) => {
    if (!s) {
      setCtx(null);
      setAllProps([]);
      return;
    }
    const { data } = await supabase.rpc("my_context");
    const c = (data as unknown as Ctx) ?? { is_super_admin: false, account_status: null, memberships: [] };
    setCtx(c);
    if (c.is_super_admin) {
      const { data: p } = await supabase.from("properties").select("id,name,timezone").order("name");
      setAllProps(p ?? []);
    } else {
      const seen = new Map<string, { id: string; name: string; timezone: string }>();
      c.memberships.forEach((m) => seen.set(m.property_id, { id: m.property_id, name: m.property_name, timezone: m.timezone }));
      setAllProps([...seen.values()]);
    }
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setTimeout(() => {
        loadCtx(s).finally(() => setLoading(false));
      }, 0);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadCtx(data.session).finally(() => setLoading(false));
    });
    return () => sub.subscription.unsubscribe();
  }, [loadCtx]);

  useEffect(() => {
    if (!allProps.length) return;
    const saved = typeof window !== "undefined" ? window.localStorage.getItem("sl-active-property") : null;
    if (activePropertyId && allProps.some((p) => p.id === activePropertyId)) return;
    setActive(saved && allProps.some((p) => p.id === saved) ? saved : (allProps[0]?.id ?? null));
  }, [allProps, activePropertyId]);

  const value = useMemo<AuthValue>(() => {
    let role: Role | null = null;
    if (ctx?.is_super_admin) role = "super_admin";
    else if (ctx?.memberships.length)
      role = ctx.memberships.reduce<Role>((a, m) => (RANK.indexOf(m.role) > RANK.indexOf(a) ? m.role : a), "resident");
    const activeProperty = allProps.find((p) => p.id === activePropertyId) ?? null;
    let propertyRole: Role | null = null;
    if (ctx?.is_super_admin) propertyRole = "super_admin";
    else if (activeProperty) {
      const ms = ctx?.memberships.filter((m) => m.property_id === activeProperty.id) ?? [];
      propertyRole = ms.reduce<Role | null>((a, m) => (!a || RANK.indexOf(m.role) > RANK.indexOf(a) ? m.role : a), null);
    }
    return {
      session,
      user: session?.user ?? null,
      loading,
      ctx,
      refresh: () => loadCtx(session),
      role,
      properties: allProps,
      activePropertyId,
      setActivePropertyId: (id) => {
        setActive(id);
        window.localStorage.setItem("sl-active-property", id);
      },
      activeProperty,
      propertyRole,
    };
  }, [session, loading, ctx, allProps, activePropertyId, loadCtx]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}

export const isAdminRole = (r: Role | null) => r === "super_admin" || r === "property_admin";
export const isStaffRole = (r: Role | null) => isAdminRole(r) || r === "security_guard";
export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Administrator",
  property_admin: "Property Administrator",
  security_guard: "Security Guard",
  resident: "Resident",
};

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "super_admin" | "property_admin" | "security_guard" | "resident";
export type Membership = { property_id: string; property_name: string; timezone: string; role: Role };
type Ctx = { is_super_admin: boolean; account_status: string | null; memberships: Membership[] };

type AuthValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  error: string | null;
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
  const queryClient = useQueryClient();
  const version = useRef(0);
  const identity = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [ctx, setCtx] = useState<Ctx | null>(null);
  const [allProps, setAllProps] = useState<{ id: string; name: string; timezone: string }[]>([]);
  const [activePropertyId, setActive] = useState<string | null>(null);

  const loadCtx = useCallback(async (s: Session | null) => {
    const request = ++version.current;
    setError(null);
    if (!s) {
      setCtx(null);
      setAllProps([]);
      setActive(null);
      setLoading(false);
      return;
    }
    try {
      const { data, error: contextError } = await supabase.rpc("my_context");
      if (contextError || !data) throw contextError ?? new Error("Missing account context");
      const c = data as unknown as Ctx;
      let props: { id: string; name: string; timezone: string }[];
      if (c.is_super_admin) {
        const { data: p, error: propertyError } = await supabase.from("properties").select("id,name,timezone").order("name");
        if (propertyError) throw propertyError;
        props = p ?? [];
      } else {
        const seen = new Map<string, { id: string; name: string; timezone: string }>();
        c.memberships.forEach((m) => seen.set(m.property_id, { id: m.property_id, name: m.property_name, timezone: m.timezone }));
        props = [...seen.values()];
      }
      if (request !== version.current) return;
      setCtx(c);
      setAllProps(props);
    } catch {
      if (request === version.current) {
        setCtx(null); setAllProps([]); setActive(null);
        setError("Your account couldn't be loaded. Please try again.");
      }
    } finally {
      if (request === version.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let disposed = false;
    let receivedEvent = false;
    let eventVersion = 0;
    const apply = (s: Session | null) => {
      if (disposed) return;
      const id = s?.user.id ?? null;
      if (identity.current !== id) {
        queryClient.clear();
        setCtx(null);
        setAllProps([]);
        setActive(null);
        setLoading(!!s);
        identity.current = id;
      }
      setSession(s);
      void loadCtx(s);
    };
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "TOKEN_REFRESHED" && receivedEvent) { setSession(s); return; }
      receivedEvent = true;
      const currentEvent = ++eventVersion;
      // Invalidate pending context immediately; defer RPC calls out of the auth callback.
      ++version.current;
      setTimeout(() => { if (currentEvent === eventVersion) apply(s); }, 0);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!receivedEvent) apply(data.session);
    }).catch(() => {
      if (!disposed && !receivedEvent) {
        setError("Sign-in couldn't be checked. Please try again.");
        setLoading(false);
      }
    });
    return () => { disposed = true; ++version.current; sub.subscription.unsubscribe(); };
  }, [loadCtx, queryClient]);

  useEffect(() => {
    if (!allProps.length) { setActive(null); return; }
    let saved: string | null = null;
    try { saved = window.localStorage.getItem("sl-active-property"); } catch { /* storage may be disabled */ }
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
      error,
      ctx,
      refresh: () => loadCtx(session),
      role,
      properties: allProps,
      activePropertyId,
      setActivePropertyId: (id) => {
        setActive(id);
        try { window.localStorage.setItem("sl-active-property", id); } catch { /* selection still works without storage */ }
      },
      activeProperty,
      propertyRole,
    };
  }, [session, loading, error, ctx, allProps, activePropertyId, loadCtx]);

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

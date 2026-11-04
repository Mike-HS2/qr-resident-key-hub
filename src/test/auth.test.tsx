import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "@/lib/auth";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), getSession: vi.fn(), listener: null as null | ((event: string, session: unknown) => void) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: mocks.rpc,
  auth: {
    getSession: mocks.getSession,
    onAuthStateChange: (fn: typeof mocks.listener) => { mocks.listener = fn; return { data: { subscription: { unsubscribe: vi.fn() } } }; },
  },
} }));
const session = { user: { id: "resident-a" }, access_token: "test-only" };
const context = { is_super_admin: false, account_status: "active", memberships: [{ property_id: "property-a", property_name: "A", timezone: "UTC", role: "resident" }] };
function Probe() {
  const auth = useAuth();
  return <div>{auth.user?.id ?? "signed-out"}|{auth.role ?? "no-role"}|{auth.error ?? "no-error"}</div>;
}
function mount() {
  const client = new QueryClient();
  client.setQueryData(["private-data"], "previous account data");
  render(<QueryClientProvider client={client}><AuthProvider><Probe /></AuthProvider></QueryClientProvider>);
  return client;
}
beforeEach(() => { vi.clearAllMocks(); mocks.listener = null; mocks.rpc.mockResolvedValue({ data: context, error: null }); });
afterEach(cleanup);
describe("Auth session reliability", () => {
  it("loads account context when token refresh is the first auth event", async () => {
    mocks.getSession.mockReturnValue(new Promise(() => {}));
    mount();
    act(() => { mocks.listener?.("TOKEN_REFRESHED", session); });
    await screen.findByText("resident-a|resident|no-error");
    expect(mocks.rpc).toHaveBeenCalledWith("my_context");
  });
  it("does not overwrite a new sign-in with a stale initial session", async () => {
    let resolve: (value: unknown) => void = () => {};
    mocks.getSession.mockReturnValue(new Promise((r) => { resolve = r; }));
    mount();
    act(() => { mocks.listener?.("SIGNED_IN", session); });
    await screen.findByText("resident-a|resident|no-error");
    await act(async () => { resolve({ data: { session: null } }); });
    expect(screen.getByText("resident-a|resident|no-error")).toBeInTheDocument();
  });
  it("ignores an old context response after sign-out and clears account cache", async () => {
    let resolve: (value: unknown) => void = () => {};
    mocks.getSession.mockResolvedValue({ data: { session } });
    mocks.rpc.mockReturnValue(new Promise((r) => { resolve = r; }));
    const client = mount();
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalled());
    act(() => { mocks.listener?.("SIGNED_OUT", null); });
    await screen.findByText("signed-out|no-role|no-error");
    await act(async () => { resolve({ data: context, error: null }); });
    expect(screen.getByText("signed-out|no-role|no-error")).toBeInTheDocument();
    expect(client.getQueryData(["private-data"])).toBeUndefined();
  });
  it("shows a retryable account error instead of inventing an unapproved account", async () => {
    mocks.getSession.mockResolvedValue({ data: { session } });
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "network failure" } });
    mount();
    await screen.findByText("resident-a|no-role|Your account couldn't be loaded. Please try again.");
  });
});
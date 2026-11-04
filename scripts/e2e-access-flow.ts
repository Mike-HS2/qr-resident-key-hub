// End-to-end security check against the live backend. Creates throwaway users/property and deletes them afterwards.
// Run: NODE_PATH=node_modules bun scripts/e2e-access-flow.ts (needs SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY, dev server on :8080)
import { createClient } from "@supabase/supabase-js";

const URL = process.env.SUPABASE_URL;
const ANON = process.env.SUPABASE_PUBLISHABLE_KEY;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !ANON || !KEY) throw new Error("Missing test backend configuration");
const admin = createClient(URL, KEY, { auth: { persistSession: false } });
const stamp = Date.now();
const results: [string, boolean, unknown?][] = [];
const check = (name: string, ok: boolean, info?: unknown) => { results.push([name, ok, info]); console.log(ok ? "PASS" : "FAIL", name, ok ? "" : JSON.stringify(info)); };
const users: string[] = [];
const properties: string[] = [];

async function mkUser(tag: string) {
  const email = `e2e-${tag}-${stamp}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: "TestPass!12345", email_confirm: true, user_metadata: { full_name: `E2E ${tag}` } });
  if (error) throw error;
  users.push(data.user.id);
  const c = createClient(URL, ANON, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password: "TestPass!12345" });
  if (s.error) throw s.error;
  return { id: data.user.id, c };
}

let propId = "";
try {
  const A = await mkUser("admin"), G = await mkUser("guard"), R = await mkUser("res"), R2 = await mkUser("res2");
  const { data: p, error: pError } = await admin.from("properties").insert({ name: `E2E ${stamp}`, timezone: "Asia/Manila" }).select().single();
  if (pError || !p) throw pError ?? new Error("Test property missing");
  propId = p.id; properties.push(p.id);
  await admin.from("profiles").update({ account_status: "active" }).in("id", users);
  await admin.from("property_memberships").insert([
    { property_id: propId, user_id: A.id, membership_role: "property_admin" },
    { property_id: propId, user_id: G.id, membership_role: "security_guard" },
    { property_id: propId, user_id: R.id, membership_role: "resident" },
    { property_id: propId, user_id: R2.id, membership_role: "resident" },
  ]);

  // admin creates units + entrances via RLS
  const u = await A.c.from("units").insert({ property_id: propId, unit_number: "12B" }).select().single();
  check("admin creates unit", !u.error, u.error);
  if (!u.data) throw new Error("Test unit missing");
  const ap1 = (await A.c.from("access_points").insert({ property_id: propId, name: "Main Gate" }).select().single()).data;
  const ap2 = (await A.c.from("access_points").insert({ property_id: propId, name: "Staff Door", allowed_credential_types: ["visitor"] }).select().single()).data;
  const ap3 = (await A.c.from("access_points").insert({ property_id: propId, name: "Lobby" }).select().single()).data;
  if (!ap1 || !ap2 || !ap3) throw new Error("Test entrance missing");
  await A.c.from("resident_assignments").insert({ user_id: R.id, unit_id: u.data.id, property_id: propId });
  const dev = await A.c.rpc("register_device", { _property: propId, _access_point: ap1.id, _name: "Gate ctrl", _type: "gate_controller", _controller: "", _simulation: false });
  check("admin registers device", !dev.error, dev.error);

  // credential
  const cred = await A.c.rpc("issue_resident_credential", { _user: R.id, _property: propId, _expires_at: new Date(Date.now() + 864e5 * 30).toISOString() });
  check("admin issues credential", !cred.error, cred.error);
  const tok = await R.c.rpc("issue_scan_token", { _cred: cred.data });
  check("resident gets scan token", !tok.error && (tok.data as { token: string }).token.startsWith("SLR."), tok.error);
  const t = (tok.data as { token: string }).token;

  const v1 = (await G.c.rpc("verify_access", { _token: t, _access_point: ap1.id })).data as Record<string, unknown>;
  check("valid resident granted", v1.decision === "granted", v1);
  check("unlock command sent to real device", v1.hardware_status === "sent", v1);
  const v1b = (await G.c.rpc("verify_access", { _token: t, _access_point: ap1.id })).data as Record<string, unknown>;
  check("rapid duplicate scan returns same decision, no new unlock", v1b.duplicate === true && v1b.reference === v1.reference, v1b);
  const v2r = await G.c.rpc("verify_access", { _token: t, _access_point: ap2.id }); if (v2r.error) console.log("ERR", v2r.error); const v2 = (v2r.data ?? {}) as Record<string, unknown>;
  check("wrong entrance denied", v2.decision === "denied" && v2.reason_code === "not_authorized_entrance", v2);
  const bad = (await G.c.rpc("verify_access", { _token: "SLR.garbage-token-123", _access_point: ap1.id })).data as Record<string, unknown>;
  check("invalid token denied", bad.decision === "denied" && bad.reason_code === "invalid_credential", bad);

  // device route
  const devKey = (dev.data as { device_key: string }).device_key, devId = (dev.data as { id: string }).id;
  const call = (body: unknown, key = devKey) => fetch("http://localhost:8080/api/public/device", { method: "POST", headers: { "content-type": "application/json", "x-device-id": devId, "x-device-key": key }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json() }));
  const wrong = await call({ action: "poll" }, "sld_wrongkeywrongkey");
  check("device with wrong key rejected", wrong.status === 401, wrong);
  const poll = await call({ action: "poll" });
  const cmds = poll.json.commands as { command_id: string }[];
  check("device polls the pending unlock", poll.status === 200 && cmds?.length === 1, poll);
  const command = cmds[0];
  if (!command) throw new Error("Missing unlock command");
  const ack = await call({ action: "ack", command_id: command.command_id, success: false, failure_code: "motor_jam" });
  check("device reports failure", ack.status === 200, ack);
  const ev = (await G.c.from("access_events").select("hardware_status").eq("verification_reference", v1.reference as string).single()).data;
  check("failure recorded, not reported as unlocked", ev?.hardware_status === "failed", ev);

  // revoke
  await A.c.rpc("revoke_credential", { _cred: cred.data, _reason: "test" });
  const v3 = (await G.c.rpc("verify_access", { _token: t, _access_point: ap3.id })).data as Record<string, unknown>;
  check("revoked credential denied", v3.decision === "denied" && v3.reason_code === "credential_revoked", v3);
  const tok2 = await R.c.rpc("issue_scan_token", { _cred: cred.data });
  check("revoked credential cannot produce new codes", !!tok2.error);

  // visitor single-use
  const now = new Date(Date.now() + 8 * 3600e3); // Asia/Manila local-ish
  const fmt = (d: Date) => d.toISOString().slice(0, 19);
  const vp = await R.c.rpc("create_visitor_pass", { _property: propId, _visitor_name: "Juan Guest", _contact: "", _access_point: null as unknown as string, _valid_from_local: fmt(new Date(now.getTime() - 60e3)), _expires_local: fmt(new Date(now.getTime() + 3600e3)), _usage: "single_use" });
  check("resident creates visitor pass", !vp.error, vp.error);
  const vt = (vp.data as { token: string }).token;
  const g1 = (await G.c.rpc("verify_access", { _token: vt, _access_point: ap3.id })).data as Record<string, unknown>;
  check("visitor pass granted first time", g1.decision === "granted", g1);
  const g2 = (await G.c.rpc("verify_access", { _token: vt, _access_point: ap2.id })).data as Record<string, unknown>;
  check("single-use pass rejected on reuse", g2.decision === "denied" && g2.reason_code === "pass_already_used", g2);

  // expired visitor pass
  const vp2 = await R.c.rpc("create_visitor_pass", { _property: propId, _visitor_name: "Late Guest", _contact: "", _access_point: null as unknown as string, _valid_from_local: fmt(new Date(now.getTime() - 60e3)), _expires_local: fmt(new Date(now.getTime() + 3600e3)), _usage: "reusable" });
  await admin.from("visitor_passes").update({ valid_from: new Date(Date.now() - 7200e3).toISOString(), expires_at: new Date(Date.now() - 3600e3).toISOString() }).eq("id", (vp2.data as { id: string }).id);
  const g3 = (await G.c.rpc("verify_access", { _token: (vp2.data as { token: string }).token, _access_point: ap3.id })).data as Record<string, unknown>;
  check("expired visitor pass rejected", g3.reason_code === "pass_expired", g3);

  // permission boundaries
  const rcred = await R2.c.from("access_credentials").select("id").eq("user_id", R.id);
  check("resident cannot read another resident's credentials", (rcred.data ?? []).length === 0, rcred.data);
  const rev = await R2.c.from("access_events").select("id").eq("subject_user_id", R.id);
  check("resident cannot read another resident's history", (rev.data ?? []).length === 0, rev.data);
  const rv = await R.c.rpc("verify_access", { _token: vt, _access_point: ap1.id });
  check("resident cannot run verification", !!rv.error);
  const esc = await G.c.from("property_memberships").insert({ property_id: propId, user_id: R.id, membership_role: "property_admin" });
  check("guard cannot grant admin role", !!esc.error);
  const esc2 = await G.c.from("user_roles").insert({ user_id: G.id, role: "super_admin" });
  check("guard cannot make self super admin", !!esc2.error);
  const forge = await G.c.from("access_events").insert({ property_id: propId, decision: "granted", reason_code: "authorized", verification_reference: "FAKE" + stamp });
  check("cannot insert fabricated events", !!forge.error);
  const del = await A.c.from("access_events").delete().eq("property_id", propId).select();
  check("admin cannot delete access history", !!del.error || (del.data ?? []).length === 0, del);
  const selfStatus = await R.c.from("profiles").update({ account_status: "suspended" }).eq("id", R.id);
  check("resident cannot change own account status", !!selfStatus.error);
  const { data: other, error: otherError } = await admin.from("properties").insert({ name: `E2E other ${stamp}` }).select().single();
  if (otherError || !other) throw otherError ?? new Error("Other test property missing");
  properties.push(other.id);
  const crossUnit = await A.c.from("units").insert({ property_id: other.id, unit_number: "X" });
  check("admin cannot manage another property", !!crossUnit.error);
} catch (e) {
  console.error("CRASH", e);
  results.push(["crash", false, String(e)]);
} finally {
  for (const id of properties.reverse()) {
    const { error } = await admin.from("properties").delete().eq("id", id);
    const remaining = await admin.from("properties").select("id").eq("id", id);
    check("temporary property removed", !error && !remaining.error && remaining.data?.length === 0, error);
  }
  for (const id of users) {
    const { error } = await admin.auth.admin.deleteUser(id);
    check("temporary account removed", !error, error);
  }
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  if (failed) process.exitCode = 1;
}

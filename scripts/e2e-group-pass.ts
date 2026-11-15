// Group pass check against the live backend. Creates throwaway users/property and deletes them afterwards.
// Run: NODE_PATH=node_modules bun scripts/e2e-group-pass.ts
import { createClient } from "@supabase/supabase-js";
const URL = process.env.SUPABASE_URL!, ANON = process.env.SUPABASE_PUBLISHABLE_KEY!, KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const admin = createClient(URL, KEY, { auth: { persistSession: false } });
const stamp = Date.now(); const users: string[] = []; let propId = ""; let fails = 0;
const check = (n: string, ok: boolean, info?: unknown) => { if (!ok) fails++; console.log(ok ? "PASS" : "FAIL", n, ok ? "" : JSON.stringify(info)); };
async function mkUser(tag: string) {
  const email = `e2e-gp-${tag}-${stamp}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: "TestPass!12345", email_confirm: true, user_metadata: { full_name: `GP ${tag}` } });
  if (error) throw error; users.push(data.user.id);
  const c = createClient(URL, ANON, { auth: { persistSession: false } });
  await c.auth.signInWithPassword({ email, password: "TestPass!12345" });
  return { id: data.user.id, c };
}
try {
  const A = await mkUser("admin"), G = await mkUser("guard"), R = await mkUser("res"), X = await mkUser("other");
  const { data: p } = await admin.from("properties").insert({ name: `GP ${stamp}`, timezone: "Asia/Manila" }).select().single();
  propId = p!.id;
  await admin.from("profiles").update({ account_status: "active" }).in("id", users);
  await admin.from("property_memberships").insert([
    { property_id: propId, user_id: A.id, membership_role: "property_admin" }, { property_id: propId, user_id: G.id, membership_role: "security_guard" },
    { property_id: propId, user_id: R.id, membership_role: "resident" }, { property_id: propId, user_id: X.id, membership_role: "resident" }]);
  const unit = (await A.c.from("units").insert({ property_id: propId, unit_number: "7A" }).select().single()).data!;
  await A.c.from("resident_assignments").insert({ user_id: R.id, unit_id: unit.id, property_id: propId });
  const ap = (await A.c.from("access_points").insert({ property_id: propId, name: "Gate" }).select().single()).data!;
  const args = { _property: propId, _resident: R.id, _representative: "Maria Santos", _members: ["Juan Cruz"], _max_people: 2, _access_point: null, _valid_from: new Date(Date.now() - 6e4).toISOString(), _expires_at: new Date(Date.now() + 36e5).toISOString() };
  const byRes = await R.c.rpc("create_group_pass", args as never);
  check("resident cannot create group pass", !!byRes.error);
  const gp = await A.c.rpc("create_group_pass", args as never);
  check("admin creates group pass", !gp.error && (gp.data as { token: string }).token.startsWith("SLG."), gp.error);
  const { id, token } = gp.data as { id: string; token: string };
  const look = await G.c.rpc("lookup_group_pass", { _token: token } as never);
  check("guard finds pass by QR", (look.data as { id: string })?.id === id && (look.data as { status: string }).status === "active", look);
  check("other resident cannot see pass", !(await X.c.from("group_passes").select("id").eq("id", id)).data?.length);
  const row = (await R.c.from("group_passes").select("unit_id,group_pass_members(id,full_name)").eq("id", id).single()).data!;
  check("host sees pass with unit", row.unit_id === unit.id && row.group_pass_members.length === 2);
  check("can't exceed people limit", !!(await R.c.rpc("add_group_member", { _pass: id, _name: "Extra" } as never)).error);
  const [m1, m2] = row.group_pass_members;
  const resCheck = await R.c.rpc("check_in_group_member", { _pass: id, _member: m1!.id, _access_point: ap.id } as never);
  check("resident cannot check in", !!resCheck.error);
  const e1 = (await G.c.rpc("check_in_group_member", { _pass: id, _member: m1!.id, _access_point: ap.id } as never)).data as { decision: string };
  check("first member granted", e1?.decision === "granted", e1);
  const e1b = (await G.c.rpc("check_in_group_member", { _pass: id, _member: m1!.id, _access_point: ap.id } as never)).data as { decision: string; reason_code: string };
  check("same member reuse denied", e1b?.decision === "denied" && e1b.reason_code === "group_member_already_entered", e1b);
  const e2 = (await G.c.rpc("check_in_group_member", { _pass: id, _member: m2!.id, _access_point: ap.id } as never)).data as { decision: string };
  check("second member granted", e2?.decision === "granted", e2);
  const st = (await G.c.rpc("lookup_group_pass", { _token: token } as never)).data as { status: string };
  check("pass now used", st?.status === "used", st);
  const ev = await A.c.from("access_events").select("decision").eq("property_id", propId);
  check("each entry recorded", ev.data?.filter((e) => e.decision === "granted").length === 2 && ev.data?.length === 3, ev.data);
  const gp2 = (await A.c.rpc("create_group_pass", { ...args, _valid_from: new Date(Date.now() - 72e5).toISOString(), _expires_at: new Date(Date.now() + 6e4).toISOString() } as never)).data as { id: string };
  await admin.from("group_passes").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("id", gp2.id);
  const m = (await admin.from("group_pass_members").select("id").eq("group_pass_id", gp2.id).limit(1).single()).data!;
  const ex = (await G.c.rpc("check_in_group_member", { _pass: gp2.id, _member: m.id, _access_point: ap.id } as never)).data as { reason_code: string };
  check("expired pass denied", ex?.reason_code === "group_pass_expired", ex);
} catch (e) { fails++; console.error(e); } finally {
  if (propId) { const d = await admin.from("properties").delete().eq("id", propId); if (d.error) console.error("cleanup", d.error); }
  for (const u of users) await admin.auth.admin.deleteUser(u);
  console.log(fails ? `${fails} FAILED` : "ALL PASSED"); if (fails) process.exitCode = 1;
}

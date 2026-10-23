import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const schema = z.object({
  email: z.string().trim().email(),
  full_name: z.string().trim().min(2).max(100),
  property_id: z.string().uuid(),
  role: z.enum(["resident", "security_guard", "property_admin"]),
  unit_id: z.string().uuid().nullable(),
  redirect_origin: z.string().url(),
});

export const inviteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => schema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: isAdmin } = await supabase.rpc("is_property_admin", { _uid: userId, _pid: data.property_id });
    if (!isAdmin) return { ok: false as const, error: "You are not an administrator of this property." };
    if (data.role === "property_admin") {
      const { data: isSuper } = await supabase.rpc("is_super_admin", { _uid: userId });
      if (!isSuper) return { ok: false as const, error: "Only super administrators can add property administrators." };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email.toLowerCase();
    let targetId: string | null = null;
    let invited = false;
    const { data: existing } = await supabaseAdmin.from("profiles").select("id").eq("email", email).maybeSingle();
    if (existing) targetId = existing.id;
    else {
      const origin = new URL(data.redirect_origin).origin;
      const { data: inv, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        redirectTo: origin + "/accept-invite",
        data: { full_name: data.full_name },
      });
      if (error || !inv.user) {
        console.error("invite failed", error);
        return { ok: false as const, error: "Could not send the invitation. Check the email address and try again." };
      }
      targetId = inv.user.id;
      invited = true;
      await supabaseAdmin.from("profiles").upsert({ id: targetId, email, full_name: data.full_name });
    }
    if (targetId === userId) return { ok: false as const, error: "You can't change your own membership." };
    await supabaseAdmin.from("profiles").update({ account_status: "active" }).eq("id", targetId).eq("account_status", "pending");
    const { error: mErr } = await supabaseAdmin
      .from("property_memberships")
      .upsert({ property_id: data.property_id, user_id: targetId, membership_role: data.role, status: "active" }, { onConflict: "property_id,user_id,membership_role" });
    if (mErr) return { ok: false as const, error: "Could not add the membership." };
    if (data.role === "resident" && data.unit_id) {
      const { data: unit } = await supabaseAdmin.from("units").select("id").eq("id", data.unit_id).eq("property_id", data.property_id).maybeSingle();
      if (unit) {
        await supabaseAdmin.from("resident_assignments").insert({ user_id: targetId, unit_id: unit.id, property_id: data.property_id });
      }
    }
    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: userId, property_id: data.property_id, action: invited ? "member_invited" : "member_added",
      entity_type: "property_memberships", entity_id: targetId, safe_metadata: { role: data.role },
    });
    await supabaseAdmin.from("notifications").insert({
      recipient_user_id: targetId, property_id: data.property_id, notification_type: "account_change",
      title: "Property access granted", message: `You were added as ${data.role.replace("_", " ")}.`, link: "/app",
    });
    return { ok: true as const, invited, user_id: targetId };
  });

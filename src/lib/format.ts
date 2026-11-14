export const REASON_LABELS: Record<string, string> = {
  authorized: "Authorized",
  group_pass: "Group pass",
  group_pass_pending: "Group pass not yet valid",
  group_pass_expired: "Group pass expired",
  group_pass_used: "Group pass fully used",
  group_pass_revoked: "Group pass revoked",
  group_member_already_entered: "This person already entered",
  invalid_credential: "Invalid credential",
  credential_revoked: "Credential revoked",
  credential_expired: "Credential expired",
  credential_not_yet_valid: "Credential not yet valid",
  qr_code_expired: "QR code expired — refresh pass",
  wrong_property: "Not authorized for this property",
  resident_inactive: "Resident account inactive",
  entrance_disabled: "Entrance disabled",
  not_authorized_entrance: "Not authorized for this entrance",
  pass_revoked: "Visitor pass revoked",
  pass_denied: "Visitor pass rejected",
  pass_pending_approval: "Visitor pass awaiting approval",
  pass_already_used: "Visitor pass already used",
  pass_not_yet_valid: "Visitor pass not yet valid",
  pass_expired: "Visitor pass expired",
  manual_override: "Manual decision by guard",
  rate_limited: "Too many attempts — wait a moment",
};

export const reasonLabel = (code: string) => REASON_LABELS[code] ?? code.replace(/_/g, " ");

export const HARDWARE_LABELS: Record<string, string> = {
  not_applicable: "No lock command",
  unavailable: "No lock connected",
  sent: "Command sent",
  acknowledged: "Lock acknowledged",
  failed: "Lock command failed",
  timeout: "Lock timed out",
  simulated: "Simulated unlock",
};

export function fmtDate(iso: string | null | undefined, tz?: string, withTime = true) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: tz || undefined,
      year: "numeric",
      month: "short",
      day: "numeric",
      ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}

export type VisitorPassLike = {
  status: string;
  valid_from: string;
  expires_at: string;
};

/** Effective visitor-pass status shown to users, derived from stored status and time window. */
export function visitorPassStatus(p: VisitorPassLike, now: Date = new Date()) {
  if (["pending", "used", "revoked", "denied"].includes(p.status)) {
    if (p.status === "pending" && new Date(p.expires_at) <= now) return "expired";
    return p.status as "pending" | "used" | "revoked" | "denied";
  }
  if (new Date(p.expires_at) <= now) return "expired";
  if (new Date(p.valid_from) > now) return "scheduled";
  return "active";
}

export type CredentialLike = { status: string; valid_from: string; expires_at: string };

export function credentialStatus(c: CredentialLike, now: Date = new Date()) {
  if (c.status !== "active") return c.status as "revoked" | "lost";
  if (new Date(c.expires_at) <= now) return "expired";
  if (new Date(c.valid_from) > now) return "scheduled";
  return "active";
}

/** Friendly message for errors raised by database functions. */
export function errMsg(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e);
  const map: Record<string, string> = {
    not_authorized: "You don't have permission to do that.",
    not_authenticated: "Please sign in again.",
    setup_already_completed: "Initial setup was already completed by another account.",
    expiry_must_be_future: "Expiry date must be in the future.",
    not_a_resident_of_property: "This person is not an active resident of the property.",
    credential_not_active: "This pass is no longer active.",
    credential_expired: "This pass has expired.",
    policy_disallows_resident_passes: "This property doesn't allow residents to create visitor passes.",
    window_too_long: "The visit window is longer than the property allows.",
    end_before_start: "The end time must be after the start time.",
    window_in_past: "The visit window has already ended.",
    reason_required: "Please give a reason (at least 5 characters).",
    subject_required: "Please enter who is entering.",
    pass_not_revocable: "This pass can no longer be cancelled.",
    pass_not_active: "This pass is no longer active.",
    cannot_change_self: "You can't change your own account status.",
    rate_limited: "Too many requests. Please wait a moment.",
  };
  for (const [k, v] of Object.entries(map)) if (m.includes(k)) return v;
  return m;
}

export type GroupPassLike = { revoked_at: string | null; valid_from: string; expires_at: string; max_people: number };
/** Pending (not started), Active, Used (all allowed entries made), Expired, or Revoked. Mirrors public.group_pass_state. */
export function groupPassStatus(g: GroupPassLike, entered: number, now: Date = new Date()) {
  if (g.revoked_at) return "revoked";
  if (entered >= g.max_people) return "used";
  if (now >= new Date(g.expires_at)) return "expired";
  if (now < new Date(g.valid_from)) return "pending";
  return "active";
}

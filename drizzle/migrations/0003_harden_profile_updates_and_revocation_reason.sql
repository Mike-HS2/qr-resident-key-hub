revoke update on public.profiles from authenticated, anon;
grant update (full_name, phone) on public.profiles to authenticated;
revoke update on public.notifications from authenticated, anon;
grant update (read_at) on public.notifications to authenticated;
revoke insert, update, delete on public.access_events, public.access_credentials, public.visitor_passes, public.unlock_commands, public.audit_logs, public.user_roles, public.scan_tokens from authenticated, anon;

create or replace function public.guard_profile_update() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') and (
    new.account_status is distinct from old.account_status or new.email is distinct from old.email
    or new.resident_code is distinct from old.resident_code or new.id is distinct from old.id) then
    raise exception 'not_authorized';
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_profile_update on public.profiles;
create trigger trg_guard_profile_update before update on public.profiles for each row execute function public.guard_profile_update();

create or replace function public.guard_notification_update() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') and (
    new.recipient_user_id is distinct from old.recipient_user_id or new.title is distinct from old.title
    or new.message is distinct from old.message or new.link is distinct from old.link or new.notification_type is distinct from old.notification_type) then
    raise exception 'not_authorized';
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_notification_update on public.notifications;
create trigger trg_guard_notification_update before update on public.notifications for each row execute function public.guard_notification_update();

create or replace function public.revoke_credential(_cred uuid, _reason text) returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select * into c from public.access_credentials where id = _cred;
  if not found or not public.is_property_admin(auth.uid(), c.property_id) then raise exception 'not_authorized'; end if;
  update public.access_credentials set status = 'revoked', revoked_at = now(), revoked_reason = left(coalesce(_reason,'revoked'),200) where id = _cred and status <> 'revoked';
  perform public.write_audit(c.property_id, 'credential_revoked', 'access_credentials', _cred, jsonb_build_object('reason', left(coalesce(_reason,''),200)));
  perform public.notify_user(c.user_id, c.property_id, 'credential_revoked', 'Access pass revoked', 'Your access pass was revoked. Contact your property administrator.', '/app/my-pass');
end $$;

create or replace function public.report_credential_lost(_cred uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select * into c from public.access_credentials where id = _cred and user_id = auth.uid();
  if not found then raise exception 'not_authorized'; end if;
  update public.access_credentials set status = 'lost', revoked_at = now(), revoked_reason = 'reported_lost' where id = _cred and status = 'active';
  perform public.write_audit(c.property_id, 'credential_reported_lost', 'access_credentials', _cred, '{}'::jsonb);
  perform public.notify_property_admins(c.property_id, 'credential_lost', 'Credential reported lost', 'A resident reported their access pass as lost. Reissue if appropriate.', '/app/residents/' || c.user_id);
end $$;

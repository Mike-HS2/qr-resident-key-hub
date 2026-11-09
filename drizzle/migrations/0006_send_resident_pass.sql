create or replace function public.send_resident_pass(_user uuid, _property uuid, _expires_at timestamptz, _message text)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid; msg text := nullif(btrim(left(coalesce(_message,''),1000)),'');
begin
  if not public.is_property_admin(auth.uid(), _property) then raise exception 'not_authorized'; end if;
  if not exists (select 1 from public.property_memberships where user_id = _user and property_id = _property and membership_role = 'resident' and status = 'active') then
    raise exception 'not_a_resident_of_property';
  end if;
  if _expires_at is null then
    if msg is null then raise exception 'message_required'; end if;
    perform public.notify_user(_user, _property, 'admin_message', 'Message from your property office', msg, '/app/notifications');
    perform public.write_audit(_property, 'resident_messaged', 'profiles', _user, '{}'::jsonb);
    return null;
  end if;
  if _expires_at <= now() then raise exception 'expiry_must_be_future'; end if;
  update public.access_credentials set status = 'revoked', revoked_at = now(), revoked_reason = 'reissued'
    where user_id = _user and property_id = _property and status = 'active';
  delete from public.scan_tokens where credential_id in (select id from public.access_credentials where user_id = _user and property_id = _property and revoked_reason = 'reissued');
  insert into public.access_credentials(user_id, property_id, expires_at, issued_by)
    values (_user, _property, _expires_at, auth.uid()) returning id into cid;
  perform public.write_audit(_property, 'credential_issued', 'access_credentials', cid, jsonb_build_object('user_id', _user, 'expires_at', _expires_at));
  perform public.notify_user(_user, _property, 'credential_issued', 'Your new access pass is ready',
    'Valid until ' || to_char(_expires_at, 'Mon DD, YYYY') || '.' || coalesce(E'\n' || msg, ''), '/app/my-pass');
  return cid;
end $$;
revoke all on function public.send_resident_pass(uuid, uuid, timestamptz, text) from public, anon;
grant execute on function public.send_resident_pass(uuid, uuid, timestamptz, text) to authenticated;
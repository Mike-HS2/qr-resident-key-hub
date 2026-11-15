create or replace function public.check_in_group_member(_pass uuid, _member uuid, _access_point uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g public.group_passes; mem record; ap record; st text; ev uuid; ref text; hs text; reason text := 'group_pass';
begin
  select * into g from public.group_passes where id = _pass for update;
  if not found or not public.is_property_staff(auth.uid(), g.property_id) then raise exception 'not_authorized'; end if;
  select * into ap from public.access_points where id = _access_point and property_id = g.property_id;
  if not found then raise exception 'invalid_access_point'; end if;
  select * into mem from public.group_pass_members where id = _member and group_pass_id = _pass for update;
  if not found then raise exception 'member_not_found'; end if;
  st := public.group_pass_state(g);
  if st <> 'active' then reason := 'group_pass_' || st;
  elsif mem.entered_at is not null then reason := 'group_member_already_entered';
  elsif g.access_point_id is not null and g.access_point_id <> ap.id then reason := 'wrong_access_point';
  elsif ap.status <> 'enabled' then reason := 'access_point_inactive';
  end if;
  ref := 'GP-' || upper(substr(md5(random()::text), 1, 8));
  insert into public.access_events(property_id, access_point_id, actor_user_id, subject_user_id, subject_label, subject_kind, method, decision, reason_code, note, verification_reference)
  values (g.property_id, ap.id, auth.uid(), g.resident_user_id, left(mem.full_name,100), 'visitor', 'qr',
    case when reason = 'group_pass' then 'granted' else 'denied' end, reason, 'Group pass of ' || g.representative_name, ref)
  returning id into ev;
  if reason = 'group_pass' then
    update public.group_pass_members set entered_at = now(), entered_by = auth.uid(), access_event_id = ev where id = _member;
    hs := public._issue_unlock(ev, ap.id);
  end if;
  return jsonb_build_object('decision', case when reason = 'group_pass' then 'granted' else 'denied' end, 'reason_code', reason, 'reference', ref, 'hardware_status', hs);
end $$;
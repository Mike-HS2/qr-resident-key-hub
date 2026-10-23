create or replace function public.verify_access(_token text, _access_point uuid, _method text default 'qr') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare ap record; h text; st record; c record; v record; pr record; prop record;
  decision text := 'denied'; reason text := 'invalid_credential'; label text := 'Unknown credential'; kind text := 'unknown';
  subj uuid; cred_id uuid; pass_id uuid; ref text; ev uuid; hs text := 'not_applicable'; dup record; unit_label text; recent int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into ap from public.access_points where id = _access_point;
  if not found then raise exception 'invalid_access_point'; end if;
  if not public.is_property_staff(auth.uid(), ap.property_id) then raise exception 'not_authorized'; end if;
  if _method not in ('qr','manual_token') then _method := 'qr'; end if;
  select * into prop from public.properties where id = ap.property_id;

  if (select count(*) from public.access_events ae where ae.actor_user_id = auth.uid() and ae.created_at > now() - interval '60 seconds') >= 60 then
    return jsonb_build_object('decision','denied','reason_code','rate_limited','reference',null,'timestamp',now(),'access_point',ap.name);
  end if;

  _token := trim(coalesce(_token,''));
  h := encode(digest(_token,'sha256'),'hex');

  select * into dup from public.access_events ae where ae.token_fingerprint = h and ae.access_point_id = ap.id and ae.actor_user_id = auth.uid()
    and ae.created_at > now() - interval '10 seconds' order by ae.created_at desc limit 1;
  if found then
    return jsonb_build_object('decision', dup.decision, 'reason_code', dup.reason_code, 'reference', dup.verification_reference,
      'timestamp', dup.created_at, 'access_point', ap.name, 'subject_label', dup.subject_label, 'subject_kind', dup.subject_kind,
      'hardware_status', dup.hardware_status, 'duplicate', true);
  end if;

  if length(_token) < 10 or length(_token) > 200 then
    reason := 'invalid_credential';
  elsif left(_token,4) = 'SLR.' then
    kind := 'resident';
    select * into st from public.scan_tokens where token_hash = h;
    if not found then reason := 'invalid_credential';
    else
      select * into c from public.access_credentials where id = st.credential_id;
      cred_id := c.id; subj := c.user_id;
      select * into pr from public.profiles where id = c.user_id;
      select string_agg(u.unit_number, ', ') into unit_label from public.resident_assignments ra join public.units u on u.id = ra.unit_id
        where ra.user_id = c.user_id and ra.property_id = c.property_id and ra.status = 'active';
      label := pr.full_name || coalesce(' · Unit ' || unit_label, '');
      if c.status = 'revoked' or c.status = 'lost' then reason := 'credential_revoked';
      elsif c.valid_from > now() then reason := 'credential_not_yet_valid';
      elsif c.expires_at <= now() then reason := 'credential_expired';
      elsif st.expires_at <= now() then reason := 'qr_code_expired';
      elsif c.property_id <> ap.property_id then reason := 'wrong_property';
      elsif pr.account_status <> 'active' then reason := 'resident_inactive';
      elsif not exists (select 1 from public.property_memberships pm where pm.user_id = c.user_id and pm.property_id = c.property_id and pm.membership_role='resident' and pm.status='active') then reason := 'resident_inactive';
      elsif ap.status <> 'enabled' then reason := 'entrance_disabled';
      elsif not ('resident' = any(ap.allowed_credential_types)) then reason := 'not_authorized_entrance';
      elsif exists (select 1 from public.resident_access_points rp where rp.user_id = c.user_id and rp.property_id = c.property_id)
        and not exists (select 1 from public.resident_access_points rp where rp.user_id = c.user_id and rp.access_point_id = ap.id) then reason := 'not_authorized_entrance';
      else decision := 'granted'; reason := 'authorized';
      end if;
    end if;
  elsif left(_token,4) = 'SLV.' then
    kind := 'visitor';
    select * into v from public.visitor_passes where token_hash = h;
    if not found then reason := 'invalid_credential';
    else
      pass_id := v.id; subj := v.created_by; label := 'Visitor · ' || v.visitor_name;
      if v.status = 'revoked' then reason := 'pass_revoked';
      elsif v.status = 'denied' then reason := 'pass_denied';
      elsif v.status = 'pending' then reason := 'pass_pending_approval';
      elsif v.status = 'used' then reason := 'pass_already_used';
      elsif v.valid_from > now() then reason := 'pass_not_yet_valid';
      elsif v.expires_at <= now() then reason := 'pass_expired';
      elsif v.property_id <> ap.property_id then reason := 'wrong_property';
      elsif ap.status <> 'enabled' then reason := 'entrance_disabled';
      elsif not ('visitor' = any(ap.allowed_credential_types)) then reason := 'not_authorized_entrance';
      elsif v.access_point_id is not null and v.access_point_id <> ap.id then reason := 'not_authorized_entrance';
      elsif v.usage_policy = 'single_use' then
        update public.visitor_passes vp set status = 'used', consumed_at = now() where vp.id = v.id and vp.status = 'scheduled';
        if found then decision := 'granted'; reason := 'authorized'; else reason := 'pass_already_used'; end if;
      else decision := 'granted'; reason := 'authorized';
      end if;
    end if;
  end if;

  ref := 'VR-' || upper(substr(md5(gen_random_uuid()::text),1,10));
  insert into public.access_events(property_id, access_point_id, credential_id, visitor_pass_id, actor_user_id, subject_user_id,
    subject_label, subject_kind, method, decision, reason_code, token_fingerprint, verification_reference)
  values (ap.property_id, ap.id, cred_id, pass_id, auth.uid(), subj, case when decision='granted' or kind<>'unknown' then label else 'Unknown credential' end,
    kind, _method, decision, reason, h, ref) returning id into ev;

  if decision = 'granted' then
    hs := public._issue_unlock(ev, ap.id);
  else
    select count(*) into recent from public.access_events ae where ae.access_point_id = ap.id and ae.decision = 'denied' and ae.created_at > now() - interval '5 minutes';
    if recent >= 3 and not exists (select 1 from public.notifications n where n.property_id = ap.property_id and n.notification_type = 'repeated_denials' and n.created_at > now() - interval '10 minutes') then
      perform public.notify_property_admins(ap.property_id, 'repeated_denials', 'Repeated denied attempts', recent || ' denied attempts at ' || ap.name || ' in the last 5 minutes.', '/app/logs');
    end if;
  end if;

  return jsonb_build_object('decision', decision, 'reason_code', reason, 'reference', ref, 'timestamp', now(), 'access_point', ap.name,
    'subject_label', case when kind = 'unknown' then null else label end, 'subject_kind', kind, 'hardware_status', hs, 'duplicate', false, 'event_id', ev);
end $$;

create or replace function public.record_manual_override(_access_point uuid, _decision text, _subject text, _reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ap record; ref text; ev uuid; hs text := 'not_applicable';
begin
  select * into ap from public.access_points where id = _access_point;
  if not found or not public.is_property_staff(auth.uid(), ap.property_id) then raise exception 'not_authorized'; end if;
  if _decision not in ('granted','denied') then raise exception 'invalid_decision'; end if;
  if length(trim(coalesce(_reason,''))) < 5 then raise exception 'reason_required'; end if;
  if length(trim(coalesce(_subject,''))) < 2 then raise exception 'subject_required'; end if;
  ref := 'MO-' || upper(substr(md5(gen_random_uuid()::text),1,10));
  insert into public.access_events(property_id, access_point_id, actor_user_id, subject_label, subject_kind, method, decision, reason_code, note, verification_reference)
  values (ap.property_id, ap.id, auth.uid(), left(trim(_subject),100), 'manual', 'manual_override', _decision, 'manual_override', left(trim(_reason),500), ref)
  returning id into ev;
  if _decision = 'granted' then hs := public._issue_unlock(ev, ap.id); end if;
  perform public.write_audit(ap.property_id, 'manual_override_' || _decision, 'access_events', ev, jsonb_build_object('access_point', ap.name));
  perform public.notify_property_admins(ap.property_id, 'manual_override', 'Manual entry recorded', 'Manual ' || _decision || ' at ' || ap.name || ': ' || left(trim(_reason),120), '/app/logs');
  return jsonb_build_object('decision', _decision, 'reason_code', 'manual_override', 'reference', ref, 'timestamp', now(), 'access_point', ap.name, 'subject_label', _subject, 'subject_kind', 'manual', 'hardware_status', hs);
end $$;

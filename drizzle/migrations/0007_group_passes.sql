create table public.group_passes (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  resident_user_id uuid not null references public.profiles(id) on delete cascade,
  unit_id uuid references public.units(id) on delete set null,
  representative_name text not null,
  max_people integer not null check (max_people between 1 and 200),
  access_point_id uuid references public.access_points(id) on delete set null,
  valid_from timestamptz not null,
  expires_at timestamptz not null,
  token_hash text not null unique,
  revoked_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create table public.group_pass_members (
  id uuid primary key default gen_random_uuid(),
  group_pass_id uuid not null references public.group_passes(id) on delete cascade,
  full_name text not null,
  is_representative boolean not null default false,
  entered_at timestamptz,
  entered_by uuid references public.profiles(id),
  access_event_id uuid references public.access_events(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.group_pass_members(group_pass_id);
grant select on public.group_passes to authenticated;
grant select on public.group_pass_members to authenticated;
grant all on public.group_passes to service_role;
grant all on public.group_pass_members to service_role;
alter table public.group_passes enable row level security;
alter table public.group_pass_members enable row level security;
create policy "staff or owning resident read group passes" on public.group_passes for select to authenticated
  using (public.is_property_staff(auth.uid(), property_id) or resident_user_id = auth.uid());
create policy "read members of visible group passes" on public.group_pass_members for select to authenticated
  using (exists (select 1 from public.group_passes g where g.id = group_pass_id
    and (public.is_property_staff(auth.uid(), g.property_id) or g.resident_user_id = auth.uid())));

create or replace function public.create_group_pass(_property uuid, _resident uuid, _representative text, _members text[],
  _max_people integer, _access_point uuid, _valid_from timestamptz, _expires_at timestamptz) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare tok text; gid uuid; u uuid; m text; n int := 0;
begin
  if not public.is_property_admin(auth.uid(), _property) then raise exception 'not_authorized'; end if;
  if not exists (select 1 from public.property_memberships where user_id = _resident and property_id = _property and membership_role = 'resident' and status = 'active') then
    raise exception 'resident_not_found'; end if;
  if length(trim(coalesce(_representative,''))) < 2 then raise exception 'representative_name_required'; end if;
  if _max_people is null or _max_people < 1 or _max_people > 200 then raise exception 'invalid_people_count'; end if;
  if _expires_at <= _valid_from then raise exception 'end_before_start'; end if;
  if _expires_at <= now() then raise exception 'window_in_past'; end if;
  if _access_point is not null and not exists (select 1 from public.access_points where id = _access_point and property_id = _property) then
    raise exception 'invalid_access_point'; end if;
  select unit_id into u from public.resident_assignments where user_id = _resident and property_id = _property and status = 'active' order by start_at desc limit 1;
  tok := 'SLG.' || translate(encode(gen_random_bytes(24), 'base64'), '+/=', '-_');
  insert into public.group_passes(property_id, resident_user_id, unit_id, representative_name, max_people, access_point_id, valid_from, expires_at, token_hash, created_by)
  values (_property, _resident, u, trim(_representative), _max_people, _access_point, _valid_from, _expires_at, encode(digest(tok,'sha256'),'hex'), auth.uid())
  returning id into gid;
  insert into public.group_pass_members(group_pass_id, full_name, is_representative) values (gid, trim(_representative), true);
  n := 1;
  foreach m in array coalesce(_members, '{}') loop
    if length(trim(m)) >= 2 and lower(trim(m)) <> lower(trim(_representative)) then
      n := n + 1;
      if n > _max_people then raise exception 'too_many_members'; end if;
      insert into public.group_pass_members(group_pass_id, full_name) values (gid, left(trim(m),100));
    end if;
  end loop;
  perform public.write_audit(_property, 'group_pass_created', 'group_passes', gid, jsonb_build_object('max_people', _max_people));
  perform public.notify_user(_resident, _property, 'group_pass', 'Group pass created', 'A group pass for ' || trim(_representative) || ' was created for you.', '/app/group-passes/' || gid);
  return jsonb_build_object('id', gid, 'token', tok);
end $$;

create or replace function public.group_pass_state(g public.group_passes) returns text
language sql stable set search_path = public as $$
  select case
    when g.revoked_at is not null then 'revoked'
    when (select count(*) from public.group_pass_members where group_pass_id = g.id and entered_at is not null) >= g.max_people then 'used'
    when now() >= g.expires_at then 'expired'
    when now() < g.valid_from then 'pending'
    else 'active' end
$$;

create or replace function public.lookup_group_pass(_token text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare g public.group_passes;
begin
  select * into g from public.group_passes where token_hash = encode(digest(trim(_token),'sha256'),'hex');
  if not found then raise exception 'group_pass_not_found'; end if;
  if not public.is_property_staff(auth.uid(), g.property_id) then raise exception 'not_authorized'; end if;
  return jsonb_build_object('id', g.id, 'status', public.group_pass_state(g));
end $$;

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
  elsif ap.status <> 'active' then reason := 'access_point_inactive';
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

create or replace function public.add_group_member(_pass uuid, _name text) returns void
language plpgsql security definer set search_path = public as $$
declare g public.group_passes;
begin
  select * into g from public.group_passes where id = _pass for update;
  if not found or not (public.is_property_admin(auth.uid(), g.property_id) or g.resident_user_id = auth.uid()) then raise exception 'not_authorized'; end if;
  if public.group_pass_state(g) not in ('pending','active') then raise exception 'pass_not_active'; end if;
  if length(trim(coalesce(_name,''))) < 2 then raise exception 'name_required'; end if;
  if (select count(*) from public.group_pass_members where group_pass_id = _pass) >= g.max_people then raise exception 'too_many_members'; end if;
  insert into public.group_pass_members(group_pass_id, full_name) values (_pass, left(trim(_name),100));
end $$;

create or replace function public.remove_group_member(_member uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g public.group_passes; mem record;
begin
  select * into mem from public.group_pass_members where id = _member;
  if not found then raise exception 'member_not_found'; end if;
  select * into g from public.group_passes where id = mem.group_pass_id;
  if not (public.is_property_admin(auth.uid(), g.property_id) or g.resident_user_id = auth.uid()) then raise exception 'not_authorized'; end if;
  if mem.entered_at is not null or mem.is_representative then raise exception 'cannot_remove_member'; end if;
  delete from public.group_pass_members where id = _member;
end $$;

create or replace function public.revoke_group_pass(_pass uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g public.group_passes;
begin
  select * into g from public.group_passes where id = _pass;
  if not found or not (public.is_property_admin(auth.uid(), g.property_id) or g.resident_user_id = auth.uid()) then raise exception 'not_authorized'; end if;
  update public.group_passes set revoked_at = now() where id = _pass and revoked_at is null;
  perform public.write_audit(g.property_id, 'group_pass_revoked', 'group_passes', _pass, '{}'::jsonb);
end $$;

revoke all on function public.create_group_pass, public.lookup_group_pass, public.check_in_group_member, public.add_group_member, public.remove_group_member, public.revoke_group_pass from public, anon;
grant execute on function public.create_group_pass, public.lookup_group_pass, public.check_in_group_member, public.add_group_member, public.remove_group_member, public.revoke_group_pass, public.group_pass_state(public.group_passes) to authenticated;
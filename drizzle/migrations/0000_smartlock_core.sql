
create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('super_admin','property_admin','security_guard','resident');

-- PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text,
  resident_code text not null unique default ('RES-' || upper(substr(md5(gen_random_uuid()::text),1,8))),
  account_status text not null default 'pending' check (account_status in ('pending','active','suspended','deactivated')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

-- PROPERTIES
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 120),
  address text not null default '',
  timezone text not null default 'UTC',
  status text not null default 'active' check (status in ('active','inactive')),
  residents_can_create_passes boolean not null default true,
  visitor_requires_approval boolean not null default false,
  max_visitor_pass_hours integer not null default 24 check (max_visitor_pass_hours between 1 and 720),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.properties to authenticated;
grant all on public.properties to service_role;
alter table public.properties enable row level security;

create table public.property_memberships (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  membership_role public.app_role not null check (membership_role <> 'super_admin'),
  status text not null default 'active' check (status in ('active','suspended','removed')),
  created_at timestamptz not null default now(),
  unique (property_id, user_id, membership_role)
);
create index on public.property_memberships(user_id);
create index on public.property_memberships(property_id, membership_role);
grant select, insert, update, delete on public.property_memberships to authenticated;
grant all on public.property_memberships to service_role;
alter table public.property_memberships enable row level security;

create table public.units (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  unit_number text not null check (length(unit_number) between 1 and 40),
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  unique (property_id, unit_number),
  unique (id, property_id)
);
grant select, insert, update, delete on public.units to authenticated;
grant all on public.units to service_role;
alter table public.units enable row level security;

create table public.resident_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  unit_id uuid not null references public.units(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  status text not null default 'active' check (status in ('active','ended')),
  start_at timestamptz not null default now(),
  end_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (unit_id, property_id) references public.units(id, property_id)
);
create index on public.resident_assignments(user_id);
create index on public.resident_assignments(property_id);
grant select, insert, update, delete on public.resident_assignments to authenticated;
grant all on public.resident_assignments to service_role;
alter table public.resident_assignments enable row level security;

create table public.access_points (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  name text not null check (length(name) between 2 and 80),
  location_description text not null default '',
  status text not null default 'enabled' check (status in ('enabled','disabled')),
  allowed_credential_types text[] not null default array['resident','visitor'],
  created_at timestamptz not null default now(),
  unique (id, property_id)
);
create index on public.access_points(property_id);
grant select, insert, update, delete on public.access_points to authenticated;
grant all on public.access_points to service_role;
alter table public.access_points enable row level security;

create table public.resident_access_points (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  access_point_id uuid not null references public.access_points(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, access_point_id),
  foreign key (access_point_id, property_id) references public.access_points(id, property_id)
);
grant select, insert, delete on public.resident_access_points to authenticated;
grant all on public.resident_access_points to service_role;
alter table public.resident_access_points enable row level security;

create table public.access_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  credential_type text not null default 'resident',
  status text not null default 'active' check (status in ('active','revoked','lost')),
  valid_from timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  revoked_reason text,
  issued_by uuid,
  created_at timestamptz not null default now()
);
create index on public.access_credentials(user_id);
create index on public.access_credentials(property_id, status);
grant select on public.access_credentials to authenticated;
grant all on public.access_credentials to service_role;
alter table public.access_credentials enable row level security;

-- short-lived scan tokens (only hashes stored)
create table public.scan_tokens (
  id uuid primary key default gen_random_uuid(),
  credential_id uuid not null references public.access_credentials(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on public.scan_tokens(credential_id);
grant all on public.scan_tokens to service_role;
alter table public.scan_tokens enable row level security;

create table public.visitor_passes (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  visitor_name text not null check (length(visitor_name) between 2 and 100),
  visitor_contact text,
  access_point_id uuid references public.access_points(id) on delete set null,
  valid_from timestamptz not null,
  expires_at timestamptz not null,
  usage_policy text not null default 'single_use' check (usage_policy in ('single_use','reusable')),
  status text not null default 'scheduled' check (status in ('pending','scheduled','used','revoked','denied')),
  token_hash text not null unique,
  consumed_at timestamptz,
  decided_by uuid,
  created_at timestamptz not null default now(),
  check (expires_at > valid_from)
);
create index on public.visitor_passes(property_id, expires_at);
create index on public.visitor_passes(created_by);
grant select on public.visitor_passes to authenticated;
grant all on public.visitor_passes to service_role;
alter table public.visitor_passes enable row level security;

create table public.access_devices (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  access_point_id uuid references public.access_points(id) on delete set null,
  name text not null check (length(name) between 2 and 80),
  device_type text not null default 'door_controller',
  controller_identifier text not null default '',
  capabilities text[] not null default array['unlock'],
  enabled boolean not null default true,
  simulation_mode boolean not null default true,
  device_key_hash text,
  last_heartbeat_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.access_devices(property_id);
grant select, update, delete on public.access_devices to authenticated;
grant all on public.access_devices to service_role;
alter table public.access_devices enable row level security;

create table public.access_events (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  access_point_id uuid references public.access_points(id) on delete set null,
  credential_id uuid references public.access_credentials(id) on delete set null,
  visitor_pass_id uuid references public.visitor_passes(id) on delete set null,
  device_id uuid references public.access_devices(id) on delete set null,
  actor_user_id uuid references public.profiles(id) on delete set null,
  subject_user_id uuid references public.profiles(id) on delete set null,
  subject_label text not null default 'Unknown',
  subject_kind text not null default 'unknown' check (subject_kind in ('resident','visitor','manual','unknown')),
  method text not null default 'qr' check (method in ('qr','manual_token','manual_override')),
  decision text not null check (decision in ('granted','denied')),
  reason_code text not null,
  note text,
  token_fingerprint text,
  verification_reference text not null unique,
  hardware_status text not null default 'not_applicable' check (hardware_status in ('not_applicable','unavailable','sent','acknowledged','failed','timeout','simulated')),
  created_at timestamptz not null default now()
);
create index on public.access_events(property_id, created_at desc);
create index on public.access_events(access_point_id, created_at desc);
create index on public.access_events(subject_user_id);
create index on public.access_events(actor_user_id, created_at desc);
grant select on public.access_events to authenticated;
grant all on public.access_events to service_role;
alter table public.access_events enable row level security;

create table public.unlock_commands (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.access_devices(id) on delete cascade,
  access_event_id uuid not null unique references public.access_events(id) on delete cascade,
  command_status text not null default 'pending' check (command_status in ('pending','delivered','acknowledged','failed','timeout','simulated')),
  requested_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '15 seconds',
  acknowledged_at timestamptz,
  completed_at timestamptz,
  failure_code text
);
create index on public.unlock_commands(device_id, command_status);
grant select on public.unlock_commands to authenticated;
grant all on public.unlock_commands to service_role;
alter table public.unlock_commands enable row level security;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid references public.properties(id) on delete cascade,
  notification_type text not null,
  title text not null,
  message text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications(recipient_user_id, created_at desc);
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid,
  property_id uuid references public.properties(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index on public.audit_logs(property_id, created_at desc);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;

-- HELPER FUNCTIONS
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_super_admin(_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(_uid, 'super_admin')
$$;

create or replace function public.is_property_admin(_uid uuid, _pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin(_uid) or exists (
    select 1 from public.property_memberships m join public.profiles p on p.id = m.user_id
    where m.user_id = _uid and m.property_id = _pid and m.membership_role = 'property_admin'
      and m.status = 'active' and p.account_status = 'active')
$$;

create or replace function public.is_property_staff(_uid uuid, _pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin(_uid) or exists (
    select 1 from public.property_memberships m join public.profiles p on p.id = m.user_id
    where m.user_id = _uid and m.property_id = _pid
      and m.membership_role in ('property_admin','security_guard')
      and m.status = 'active' and p.account_status = 'active')
$$;

create or replace function public.is_property_member(_uid uuid, _pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin(_uid) or exists (
    select 1 from public.property_memberships m
    where m.user_id = _uid and m.property_id = _pid and m.status = 'active')
$$;

create or replace function public.shares_admin_property(_uid uuid, _other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin(_uid) or exists (
    select 1 from public.property_memberships a
    join public.property_memberships b on b.property_id = a.property_id
    where a.user_id = _uid and a.membership_role = 'property_admin' and a.status = 'active'
      and b.user_id = _other)
$$;

create or replace function public.write_audit(_pid uuid, _action text, _etype text, _eid uuid, _meta jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.audit_logs(actor_user_id, property_id, action, entity_type, entity_id, safe_metadata)
  values (auth.uid(), _pid, _action, _etype, _eid, coalesce(_meta,'{}'::jsonb))
$$;
revoke execute on function public.write_audit(uuid,text,text,uuid,jsonb) from public, anon, authenticated;

create or replace function public.notify_property_admins(_pid uuid, _type text, _title text, _msg text, _link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications(recipient_user_id, property_id, notification_type, title, message, link)
  select distinct m.user_id, _pid, _type, _title, _msg, _link
  from public.property_memberships m
  where m.property_id = _pid and m.membership_role = 'property_admin' and m.status = 'active'
  union
  select r.user_id, _pid, _type, _title, _msg, _link from public.user_roles r where r.role = 'super_admin'
$$;
revoke execute on function public.notify_property_admins(uuid,text,text,text,text) from public, anon, authenticated;

create or replace function public.notify_user(_uid uuid, _pid uuid, _type text, _title text, _msg text, _link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications(recipient_user_id, property_id, notification_type, title, message, link)
  values (_uid, _pid, _type, _title, _msg, _link)
$$;
revoke execute on function public.notify_user(uuid,uuid,text,text,text,text) from public, anon, authenticated;

-- updated_at
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger trg_profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger trg_properties_touch before update on public.properties for each row execute function public.touch_updated_at();
create trigger trg_devices_touch before update on public.access_devices for each row execute function public.touch_updated_at();

-- profile on signup
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email, full_name)
  values (new.id, coalesce(new.email,''), coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email,''),'@',1)))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- generic audit trigger for management tables
create or replace function public.audit_row_change() returns trigger language plpgsql security definer set search_path = public as $$
declare r record; pid uuid;
begin
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  begin pid := (to_jsonb(r)->>'property_id')::uuid; exception when others then pid := null; end;
  if tg_table_name = 'properties' then pid := r.id; end if;
  insert into public.audit_logs(actor_user_id, property_id, action, entity_type, entity_id, safe_metadata)
  values (auth.uid(), pid, lower(tg_op), tg_table_name, r.id, '{}'::jsonb);
  return null;
end $$;
create trigger audit_properties after insert or update or delete on public.properties for each row execute function public.audit_row_change();
create trigger audit_units after insert or update or delete on public.units for each row execute function public.audit_row_change();
create trigger audit_aps after insert or update or delete on public.access_points for each row execute function public.audit_row_change();
create trigger audit_members after insert or update or delete on public.property_memberships for each row execute function public.audit_row_change();
create trigger audit_assign after insert or update or delete on public.resident_assignments for each row execute function public.audit_row_change();
create trigger audit_rap after insert or delete on public.resident_access_points for each row execute function public.audit_row_change();
create trigger audit_devices after update or delete on public.access_devices for each row execute function public.audit_row_change();

-- RLS POLICIES
create policy "profiles self or admin read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_admin_property(auth.uid(), id));
create policy "profiles self update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "roles self read" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin(auth.uid()));

create policy "properties member read" on public.properties for select to authenticated
  using (public.is_property_member(auth.uid(), id));
create policy "properties super insert" on public.properties for insert to authenticated
  with check (public.is_super_admin(auth.uid()));
create policy "properties admin update" on public.properties for update to authenticated
  using (public.is_property_admin(auth.uid(), id)) with check (public.is_property_admin(auth.uid(), id));

create policy "memberships read" on public.property_memberships for select to authenticated
  using (user_id = auth.uid() or public.is_property_staff(auth.uid(), property_id));
create policy "memberships admin insert" on public.property_memberships for insert to authenticated
  with check (public.is_property_admin(auth.uid(), property_id) and user_id <> auth.uid()
    and (membership_role in ('security_guard','resident') or public.is_super_admin(auth.uid())));
create policy "memberships admin update" on public.property_memberships for update to authenticated
  using (public.is_property_admin(auth.uid(), property_id) and user_id <> auth.uid()
    and (membership_role in ('security_guard','resident') or public.is_super_admin(auth.uid())))
  with check (public.is_property_admin(auth.uid(), property_id) and user_id <> auth.uid()
    and (membership_role in ('security_guard','resident') or public.is_super_admin(auth.uid())));
create policy "memberships admin delete" on public.property_memberships for delete to authenticated
  using (public.is_property_admin(auth.uid(), property_id) and user_id <> auth.uid()
    and (membership_role in ('security_guard','resident') or public.is_super_admin(auth.uid())));

create policy "units member read" on public.units for select to authenticated using (public.is_property_member(auth.uid(), property_id));
create policy "units admin write" on public.units for insert to authenticated with check (public.is_property_admin(auth.uid(), property_id));
create policy "units admin update" on public.units for update to authenticated using (public.is_property_admin(auth.uid(), property_id)) with check (public.is_property_admin(auth.uid(), property_id));
create policy "units admin delete" on public.units for delete to authenticated using (public.is_property_admin(auth.uid(), property_id));

create policy "assign read" on public.resident_assignments for select to authenticated using (user_id = auth.uid() or public.is_property_staff(auth.uid(), property_id));
create policy "assign admin insert" on public.resident_assignments for insert to authenticated with check (public.is_property_admin(auth.uid(), property_id));
create policy "assign admin update" on public.resident_assignments for update to authenticated using (public.is_property_admin(auth.uid(), property_id)) with check (public.is_property_admin(auth.uid(), property_id));
create policy "assign admin delete" on public.resident_assignments for delete to authenticated using (public.is_property_admin(auth.uid(), property_id));

create policy "ap member read" on public.access_points for select to authenticated using (public.is_property_member(auth.uid(), property_id));
create policy "ap admin insert" on public.access_points for insert to authenticated with check (public.is_property_admin(auth.uid(), property_id));
create policy "ap admin update" on public.access_points for update to authenticated using (public.is_property_admin(auth.uid(), property_id)) with check (public.is_property_admin(auth.uid(), property_id));
create policy "ap admin delete" on public.access_points for delete to authenticated using (public.is_property_admin(auth.uid(), property_id));

create policy "rap read" on public.resident_access_points for select to authenticated using (user_id = auth.uid() or public.is_property_staff(auth.uid(), property_id));
create policy "rap admin insert" on public.resident_access_points for insert to authenticated with check (public.is_property_admin(auth.uid(), property_id));
create policy "rap admin delete" on public.resident_access_points for delete to authenticated using (public.is_property_admin(auth.uid(), property_id));

create policy "cred read" on public.access_credentials for select to authenticated using (user_id = auth.uid() or public.is_property_admin(auth.uid(), property_id));

create policy "vp read" on public.visitor_passes for select to authenticated using (created_by = auth.uid() or public.is_property_staff(auth.uid(), property_id));

create policy "dev read" on public.access_devices for select to authenticated using (public.is_property_staff(auth.uid(), property_id));
create policy "dev admin update" on public.access_devices for update to authenticated using (public.is_property_admin(auth.uid(), property_id)) with check (public.is_property_admin(auth.uid(), property_id));
create policy "dev admin delete" on public.access_devices for delete to authenticated using (public.is_property_admin(auth.uid(), property_id));

create policy "events read" on public.access_events for select to authenticated
  using (subject_user_id = auth.uid() or public.is_property_staff(auth.uid(), property_id));

create policy "cmd read" on public.unlock_commands for select to authenticated
  using (exists (select 1 from public.access_devices d where d.id = device_id and public.is_property_staff(auth.uid(), d.property_id)));

create policy "notif own read" on public.notifications for select to authenticated using (recipient_user_id = auth.uid());
create policy "notif own update" on public.notifications for update to authenticated using (recipient_user_id = auth.uid()) with check (recipient_user_id = auth.uid());
create policy "notif own delete" on public.notifications for delete to authenticated using (recipient_user_id = auth.uid());

create policy "audit admin read" on public.audit_logs for select to authenticated
  using (public.is_super_admin(auth.uid()) or (property_id is not null and public.is_property_admin(auth.uid(), property_id)));

-- prevent removing an active super admin's own lockout etc: devices insert only via RPC (no insert grant)

-- SETUP
create or replace function public.system_needs_setup() returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.user_roles where role = 'super_admin')
$$;

create or replace function public.claim_initial_super_admin() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  perform pg_advisory_xact_lock(424242);
  if exists (select 1 from public.user_roles where role = 'super_admin') then
    raise exception 'setup_already_completed';
  end if;
  insert into public.user_roles(user_id, role) values (auth.uid(), 'super_admin');
  update public.profiles set account_status = 'active' where id = auth.uid();
  perform public.write_audit(null, 'initial_setup', 'user_roles', auth.uid(), '{}'::jsonb);
  return true;
end $$;

create or replace function public.my_context() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'is_super_admin', public.is_super_admin(auth.uid()),
    'account_status', (select account_status from public.profiles where id = auth.uid()),
    'memberships', coalesce((select jsonb_agg(jsonb_build_object('property_id', m.property_id, 'property_name', p.name, 'timezone', p.timezone, 'role', m.membership_role))
       from public.property_memberships m join public.properties p on p.id = m.property_id
       where m.user_id = auth.uid() and m.status = 'active'), '[]'::jsonb)
  )
$$;

-- Admin: set account status
create or replace function public.admin_set_account_status(_user uuid, _status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if _status not in ('active','suspended','deactivated') then raise exception 'invalid_status'; end if;
  if _user = auth.uid() then raise exception 'cannot_change_self'; end if;
  if not public.is_super_admin(auth.uid()) then
    -- property admins may only change residents/guards in their properties, never admins
    if not exists (select 1 from public.property_memberships a join public.property_memberships b on b.property_id = a.property_id
       where a.user_id = auth.uid() and a.membership_role = 'property_admin' and a.status='active' and b.user_id = _user)
      or exists (select 1 from public.property_memberships where user_id = _user and membership_role = 'property_admin')
      or public.is_super_admin(_user) then
      raise exception 'not_authorized';
    end if;
  end if;
  update public.profiles set account_status = _status where id = _user;
  if _status <> 'active' then
    update public.access_credentials set status = 'revoked', revoked_at = now(), revoked_reason = 'account_' || _status
      where user_id = _user and status = 'active';
  end if;
  perform public.write_audit(null, 'account_status_' || _status, 'profiles', _user, '{}'::jsonb);
  perform public.notify_user(_user, null, 'account_change', 'Account status changed', 'Your account is now ' || _status || '.', '/app/profile');
end $$;

-- CREDENTIALS
create or replace function public.issue_resident_credential(_user uuid, _property uuid, _expires_at timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if not public.is_property_admin(auth.uid(), _property) then raise exception 'not_authorized'; end if;
  if _expires_at <= now() then raise exception 'expiry_must_be_future'; end if;
  if not exists (select 1 from public.property_memberships where user_id = _user and property_id = _property and membership_role = 'resident' and status = 'active') then
    raise exception 'not_a_resident_of_property';
  end if;
  update public.access_credentials set status = 'revoked', revoked_at = now(), revoked_reason = 'reissued'
    where user_id = _user and property_id = _property and status = 'active';
  insert into public.access_credentials(user_id, property_id, expires_at, issued_by)
    values (_user, _property, _expires_at, auth.uid()) returning id into cid;
  perform public.write_audit(_property, 'credential_issued', 'access_credentials', cid, jsonb_build_object('user_id', _user));
  perform public.notify_user(_user, _property, 'credential_issued', 'New access pass issued', 'Your QR access pass is ready.', '/app/my-pass');
  return cid;
end $$;

create or replace function public.revoke_credential(_cred uuid, _reason text) returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select * into c from public.access_credentials where id = _cred;
  if not found or not public.is_property_admin(auth.uid(), c.property_id) then raise exception 'not_authorized'; end if;
  update public.access_credentials set status = 'revoked', revoked_at = now(), revoked_reason = left(coalesce(_reason,'revoked'),200) where id = _cred and status <> 'revoked';
  delete from public.scan_tokens where credential_id = _cred;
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
  delete from public.scan_tokens where credential_id = _cred;
  perform public.write_audit(c.property_id, 'credential_reported_lost', 'access_credentials', _cred, '{}'::jsonb);
  perform public.notify_property_admins(c.property_id, 'credential_lost', 'Credential reported lost', 'A resident reported their access pass as lost. Reissue if appropriate.', '/app/residents/' || c.user_id);
end $$;

create or replace function public.issue_scan_token(_cred uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c record; tok text; exp timestamptz;
begin
  select * into c from public.access_credentials where id = _cred and user_id = auth.uid();
  if not found then raise exception 'not_authorized'; end if;
  if c.status <> 'active' then raise exception 'credential_not_active'; end if;
  if c.expires_at <= now() then raise exception 'credential_expired'; end if;
  delete from public.scan_tokens where credential_id = _cred and expires_at < now() - interval '5 minutes';
  if (select count(*) from public.scan_tokens where credential_id = _cred and expires_at > now()) > 10 then
    raise exception 'rate_limited';
  end if;
  tok := 'SLR.' || translate(encode(gen_random_bytes(24), 'base64'), '+/=', '-_');
  exp := now() + interval '120 seconds';
  insert into public.scan_tokens(credential_id, token_hash, expires_at) values (_cred, encode(digest(tok, 'sha256'), 'hex'), exp);
  return jsonb_build_object('token', tok, 'expires_at', exp);
end $$;

-- VISITOR PASSES
create or replace function public.create_visitor_pass(_property uuid, _visitor_name text, _contact text, _access_point uuid,
  _valid_from_local timestamp, _expires_local timestamp, _usage text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare p record; is_admin boolean; vf timestamptz; ve timestamptz; tok text; vid uuid; st text;
begin
  select * into p from public.properties where id = _property and status = 'active';
  if not found then raise exception 'property_not_found'; end if;
  is_admin := public.is_property_admin(auth.uid(), _property);
  if not is_admin then
    if not exists (select 1 from public.property_memberships m join public.profiles pr on pr.id = m.user_id
      where m.user_id = auth.uid() and m.property_id = _property and m.membership_role = 'resident' and m.status='active' and pr.account_status='active') then
      raise exception 'not_authorized';
    end if;
    if not p.residents_can_create_passes then raise exception 'policy_disallows_resident_passes'; end if;
  end if;
  if length(trim(coalesce(_visitor_name,''))) < 2 then raise exception 'visitor_name_required'; end if;
  if _usage not in ('single_use','reusable') then raise exception 'invalid_usage_policy'; end if;
  vf := _valid_from_local at time zone p.timezone;
  ve := _expires_local at time zone p.timezone;
  if ve <= vf then raise exception 'end_before_start'; end if;
  if ve <= now() then raise exception 'window_in_past'; end if;
  if ve - vf > make_interval(hours => p.max_visitor_pass_hours) then raise exception 'window_too_long'; end if;
  if _access_point is not null and not exists (select 1 from public.access_points where id = _access_point and property_id = _property) then
    raise exception 'invalid_access_point';
  end if;
  st := case when p.visitor_requires_approval and not is_admin then 'pending' else 'scheduled' end;
  tok := 'SLV.' || translate(encode(gen_random_bytes(24), 'base64'), '+/=', '-_');
  insert into public.visitor_passes(property_id, created_by, visitor_name, visitor_contact, access_point_id, valid_from, expires_at, usage_policy, status, token_hash)
  values (_property, auth.uid(), trim(_visitor_name), nullif(trim(coalesce(_contact,'')),''), _access_point, vf, ve, _usage, st, encode(digest(tok,'sha256'),'hex'))
  returning id into vid;
  perform public.write_audit(_property, 'visitor_pass_created', 'visitor_passes', vid, jsonb_build_object('status', st));
  if st = 'pending' then
    perform public.notify_property_admins(_property, 'visitor_pass_pending', 'Visitor pass awaiting approval', 'A resident requested a visitor pass.', '/app/visitors/' || vid);
  end if;
  return jsonb_build_object('id', vid, 'token', tok, 'status', st);
end $$;

create or replace function public.rotate_visitor_pass_token(_pass uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v record; tok text;
begin
  select * into v from public.visitor_passes where id = _pass;
  if not found or not (v.created_by = auth.uid() or public.is_property_admin(auth.uid(), v.property_id)) then raise exception 'not_authorized'; end if;
  if v.status not in ('pending','scheduled') or v.expires_at <= now() then raise exception 'pass_not_active'; end if;
  tok := 'SLV.' || translate(encode(gen_random_bytes(24), 'base64'), '+/=', '-_');
  update public.visitor_passes set token_hash = encode(digest(tok,'sha256'),'hex') where id = _pass;
  perform public.write_audit(v.property_id, 'visitor_pass_token_rotated', 'visitor_passes', _pass, '{}'::jsonb);
  return jsonb_build_object('token', tok);
end $$;

create or replace function public.decide_visitor_pass(_pass uuid, _approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v record;
begin
  select * into v from public.visitor_passes where id = _pass;
  if not found or not public.is_property_admin(auth.uid(), v.property_id) then raise exception 'not_authorized'; end if;
  if v.status <> 'pending' then raise exception 'pass_not_pending'; end if;
  update public.visitor_passes set status = case when _approve then 'scheduled' else 'denied' end, decided_by = auth.uid() where id = _pass;
  perform public.write_audit(v.property_id, case when _approve then 'visitor_pass_approved' else 'visitor_pass_rejected' end, 'visitor_passes', _pass, '{}'::jsonb);
  perform public.notify_user(v.created_by, v.property_id, 'visitor_pass_decision',
    case when _approve then 'Visitor pass approved' else 'Visitor pass rejected' end,
    'Your pass for ' || v.visitor_name || ' was ' || case when _approve then 'approved.' else 'rejected.' end, '/app/visitors/' || _pass);
end $$;

create or replace function public.revoke_visitor_pass(_pass uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v record;
begin
  select * into v from public.visitor_passes where id = _pass;
  if not found or not (v.created_by = auth.uid() or public.is_property_admin(auth.uid(), v.property_id)) then raise exception 'not_authorized'; end if;
  if v.status not in ('pending','scheduled') then raise exception 'pass_not_revocable'; end if;
  update public.visitor_passes set status = 'revoked' where id = _pass;
  perform public.write_audit(v.property_id, 'visitor_pass_revoked', 'visitor_passes', _pass, '{}'::jsonb);
end $$;

-- DEVICES
create or replace function public.register_device(_property uuid, _access_point uuid, _name text, _type text, _controller text, _simulation boolean) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare did uuid; k text;
begin
  if not public.is_property_admin(auth.uid(), _property) then raise exception 'not_authorized'; end if;
  if _access_point is not null and not exists (select 1 from public.access_points where id = _access_point and property_id = _property) then raise exception 'invalid_access_point'; end if;
  k := 'sld_' || encode(gen_random_bytes(24), 'hex');
  insert into public.access_devices(property_id, access_point_id, name, device_type, controller_identifier, simulation_mode, device_key_hash)
  values (_property, _access_point, trim(_name), coalesce(_type,'door_controller'), coalesce(_controller,''), coalesce(_simulation,true), encode(digest(k,'sha256'),'hex'))
  returning id into did;
  perform public.write_audit(_property, 'device_registered', 'access_devices', did, jsonb_build_object('simulation', _simulation));
  return jsonb_build_object('id', did, 'device_key', k);
end $$;

create or replace function public.rotate_device_key(_device uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare d record; k text;
begin
  select * into d from public.access_devices where id = _device;
  if not found or not public.is_property_admin(auth.uid(), d.property_id) then raise exception 'not_authorized'; end if;
  k := 'sld_' || encode(gen_random_bytes(24), 'hex');
  update public.access_devices set device_key_hash = encode(digest(k,'sha256'),'hex') where id = _device;
  perform public.write_audit(d.property_id, 'device_key_rotated', 'access_devices', _device, '{}'::jsonb);
  return jsonb_build_object('device_key', k);
end $$;

-- internal: issue unlock for granted event
create or replace function public._issue_unlock(_event uuid, _ap uuid) returns text
language plpgsql security definer set search_path = public as $$
declare d record; hs text;
begin
  select * into d from public.access_devices where access_point_id = _ap and enabled order by created_at limit 1;
  if not found then hs := 'unavailable';
  elsif d.simulation_mode then
    insert into public.unlock_commands(device_id, access_event_id, command_status, acknowledged_at, completed_at)
      values (d.id, _event, 'simulated', now(), now());
    hs := 'simulated';
  else
    insert into public.unlock_commands(device_id, access_event_id, command_status) values (d.id, _event, 'pending');
    hs := 'sent';
  end if;
  update public.access_events set hardware_status = hs, device_id = d.id where id = _event;
  return hs;
end $$;
revoke execute on function public._issue_unlock(uuid,uuid) from public, anon, authenticated;

-- VERIFY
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

  -- rate limit: 60 verifications per minute per operator
  if (select count(*) from public.access_events where actor_user_id = auth.uid() and created_at > now() - interval '60 seconds') >= 60 then
    return jsonb_build_object('decision','denied','reason_code','rate_limited','reference',null,'timestamp',now(),'access_point',ap.name);
  end if;

  _token := trim(coalesce(_token,''));
  h := encode(digest(_token,'sha256'),'hex');

  -- idempotency: same token at same entrance by same operator within 10s returns prior decision
  select * into dup from public.access_events where token_fingerprint = h and access_point_id = ap.id and actor_user_id = auth.uid()
    and created_at > now() - interval '10 seconds' order by created_at desc limit 1;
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
      elsif not exists (select 1 from public.property_memberships where user_id = c.user_id and property_id = c.property_id and membership_role='resident' and status='active') then reason := 'resident_inactive';
      elsif ap.status <> 'enabled' then reason := 'entrance_disabled';
      elsif not ('resident' = any(ap.allowed_credential_types)) then reason := 'not_authorized_entrance';
      elsif exists (select 1 from public.resident_access_points where user_id = c.user_id and property_id = c.property_id)
        and not exists (select 1 from public.resident_access_points where user_id = c.user_id and access_point_id = ap.id) then reason := 'not_authorized_entrance';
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
        update public.visitor_passes set status = 'used', consumed_at = now() where id = v.id and status = 'scheduled';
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
    select count(*) into recent from public.access_events where access_point_id = ap.id and decision = 'denied' and created_at > now() - interval '5 minutes';
    if recent >= 3 and not exists (select 1 from public.notifications where property_id = ap.property_id and notification_type = 'repeated_denials' and created_at > now() - interval '10 minutes') then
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

-- DEVICE API (service role only, called by authenticated device route)
create or replace function public.device_api(_device uuid, _key text, _action text, _command uuid default null, _success boolean default null, _failure text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare d record; cmd record; res jsonb;
begin
  select * into d from public.access_devices where id = _device;
  if not found or d.device_key_hash is null or d.device_key_hash <> encode(digest(coalesce(_key,''),'sha256'),'hex') then
    return jsonb_build_object('ok', false, 'error', 'unauthorized');
  end if;
  if not d.enabled then return jsonb_build_object('ok', false, 'error', 'device_disabled'); end if;
  update public.access_devices set last_heartbeat_at = now() where id = _device;
  if _action = 'heartbeat' then return jsonb_build_object('ok', true); end if;
  if _action = 'poll' then
    -- expire stale
    for cmd in update public.unlock_commands set command_status = 'timeout', completed_at = now(), failure_code = 'timeout'
      where device_id = _device and command_status in ('pending','delivered') and expires_at < now() returning * loop
      update public.access_events set hardware_status = 'timeout' where id = cmd.access_event_id;
    end loop;
    select coalesce(jsonb_agg(jsonb_build_object('command_id', u.id, 'action', 'unlock', 'expires_at', u.expires_at, 'duration_ms', 5000)), '[]'::jsonb) into res
      from public.unlock_commands u where u.device_id = _device and u.command_status = 'pending' and u.expires_at >= now();
    update public.unlock_commands set command_status = 'delivered' where device_id = _device and command_status = 'pending' and expires_at >= now();
    return jsonb_build_object('ok', true, 'commands', res);
  end if;
  if _action = 'ack' then
    select * into cmd from public.unlock_commands where id = _command and device_id = _device;
    if not found then return jsonb_build_object('ok', false, 'error', 'unknown_command'); end if;
    if cmd.command_status not in ('pending','delivered') then return jsonb_build_object('ok', false, 'error', 'command_closed'); end if;
    if coalesce(_success,false) then
      update public.unlock_commands set command_status = 'acknowledged', acknowledged_at = now(), completed_at = now() where id = cmd.id;
      update public.access_events set hardware_status = 'acknowledged' where id = cmd.access_event_id;
    else
      update public.unlock_commands set command_status = 'failed', completed_at = now(), failure_code = left(coalesce(_failure,'device_error'),60) where id = cmd.id;
      update public.access_events set hardware_status = 'failed' where id = cmd.access_event_id;
      perform public.notify_property_admins(d.property_id, 'unlock_failed', 'Unlock command failed', d.name || ' reported a failed unlock (' || left(coalesce(_failure,'device_error'),60) || ').', '/app/devices');
    end if;
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'error', 'unknown_action');
end $$;
revoke execute on function public.device_api(uuid,text,text,uuid,boolean,text) from public, anon, authenticated;
grant execute on function public.device_api(uuid,text,text,uuid,boolean,text) to service_role;

-- STATS (security invoker -> RLS applies)
create or replace function public.access_stats(_property uuid, _from timestamptz, _to timestamptz) returns jsonb
language sql stable security invoker set search_path = public as $$
  with ev as (
    select * from public.access_events e where e.created_at >= _from and e.created_at < _to and (_property is null or e.property_id = _property)
  )
  select jsonb_build_object(
    'total', (select count(*) from ev),
    'granted', (select count(*) from ev where decision='granted'),
    'denied', (select count(*) from ev where decision='denied'),
    'daily', coalesce((select jsonb_agg(x order by x->>'day') from (select jsonb_build_object('day', to_char(date_trunc('day', created_at),'YYYY-MM-DD'), 'granted', count(*) filter (where decision='granted'), 'denied', count(*) filter (where decision='denied')) x from ev group by date_trunc('day', created_at)) s), '[]'::jsonb),
    'hourly', coalesce((select jsonb_agg(x order by (x->>'hour')::int) from (select jsonb_build_object('hour', extract(hour from created_at)::int, 'count', count(*)) x from ev group by extract(hour from created_at)) s), '[]'::jsonb),
    'by_entrance', coalesce((select jsonb_agg(x order by (x->>'count')::int desc) from (select jsonb_build_object('name', coalesce(ap.name,'Removed entrance'), 'count', count(*), 'denied', count(*) filter (where ev.decision='denied')) x from ev left join public.access_points ap on ap.id = ev.access_point_id group by ap.name) s), '[]'::jsonb),
    'by_reason', coalesce((select jsonb_agg(x) from (select jsonb_build_object('reason', reason_code, 'count', count(*)) x from ev where decision='denied' group by reason_code) s), '[]'::jsonb),
    'visitor_entries', (select count(*) from ev where subject_kind='visitor' and decision='granted'),
    'manual_overrides', (select count(*) from ev where method='manual_override'),
    'hardware', coalesce((select jsonb_object_agg(hardware_status, n) from (select hardware_status, count(*) n from ev group by hardware_status) s), '{}'::jsonb)
  )
$$;

alter publication supabase_realtime add table public.access_events;
alter publication supabase_realtime add table public.notifications;

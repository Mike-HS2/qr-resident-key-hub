create or replace function public._issue_unlock(_event uuid, _ap uuid) returns text
language plpgsql security definer set search_path = public as $$
declare d record; hs text; did uuid;
begin
  select * into d from public.access_devices ad where ad.access_point_id = _ap and ad.enabled order by ad.created_at limit 1;
  if not found then hs := 'unavailable'; did := null;
  else
    did := d.id;
    if d.simulation_mode then
      insert into public.unlock_commands(device_id, access_event_id, command_status, acknowledged_at, completed_at)
        values (d.id, _event, 'simulated', now(), now());
      hs := 'simulated';
    else
      insert into public.unlock_commands(device_id, access_event_id, command_status) values (d.id, _event, 'pending');
      hs := 'sent';
    end if;
  end if;
  update public.access_events set hardware_status = hs, device_id = did where id = _event;
  return hs;
end $$;
revoke execute on function public._issue_unlock(uuid,uuid) from public, anon, authenticated;

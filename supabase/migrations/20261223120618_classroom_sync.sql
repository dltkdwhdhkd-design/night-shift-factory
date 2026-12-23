-- Only the two invoker functions are exposed through the Data API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

create table private.factory_rooms (
  code text primary key check (code ~ '^[0-9]{6}$'),
  room_id uuid unique not null default gen_random_uuid(),
  owner_hash bytea not null,
  paths uuid[] not null default array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()],
  report jsonb not null,
  expires timestamptz not null
);
create index factory_rooms_expiry on private.factory_rooms(expires);
create table private.factory_relays (
  slot smallint primary key check (slot between 1 and 4),
  room_id uuid references private.factory_rooms(room_id) on delete cascade,
  client uuid,
  expires timestamptz
);
create index factory_relays_room on private.factory_relays(room_id);
alter table private.factory_rooms enable row level security;
alter table private.factory_relays enable row level security;
revoke all on private.factory_rooms, private.factory_relays from public, anon, authenticated;

-- Host authentication uses an independent capability derived from the local
-- restore key. No seat keys, nicknames, waypoints or IPs are part of a report.
create function private.factory_host(p_code text, p_key text, p_report jsonb, p_live uuid[], p_close boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  h bytea;
  rec private.factory_rooms;
  team jsonb;
  t timestamptz := clock_timestamp();
begin
  if p_code is null or p_code !~ '^[0-9]{6}$' or p_key is null
     or p_key !~ '^[a-f0-9]{64}$' or cardinality(p_live) > 4 then
    raise exception 'invalid room';
  end if;
  h := sha256(convert_to(p_key, 'UTF8'));
  if p_close then
    delete from private.factory_rooms where code=p_code and owner_hash=h;
    return jsonb_build_object('closed',found);
  end if;
  if p_report is null or octet_length(p_report::text)>1024
    or jsonb_typeof(p_report) <> 'object'
    or not (p_report ?& array['phase','round','teams'])
    or (p_report - 'phase' - 'round' - 'teams') <> '{}'::jsonb
    or coalesce(p_report->>'phase','') not in ('lobby','count','work','vote','result')
    or (p_report->'round')::text !~ '^[0-9]{1,6}$'
    or jsonb_typeof(p_report->'teams') <> 'array'
    or jsonb_array_length(p_report->'teams') not between 1 and 8 then
    raise exception 'invalid report';
  end if;
  for team in select jsonb_array_elements(p_report->'teams') loop
    if jsonb_typeof(team) <> 'array' or jsonb_array_length(team) <> 6
      or exists (select from jsonb_array_elements(team) v where v::text !~ '^-?[0-9]{1,9}$')
      or (team->>0)::integer not between 0 and 4
      or (team->>5)::integer not between 0 and 1 then
      raise exception 'invalid totals';
    end if;
  end loop;
  delete from private.factory_rooms where expires<t and code<>p_code;
  -- Serialize conflicting claims for the same code, including a tab restore.
  perform pg_advisory_xact_lock(7842, p_code::integer);
  select * into rec from private.factory_rooms where code=p_code for update;
  if found and rec.owner_hash<>h then
    if rec.expires>t then return '{"busy":true}'::jsonb; end if;
    delete from private.factory_rooms where code=p_code;
    rec := null;
  end if;
  if rec.room_id is null then
    insert into private.factory_rooms(code,owner_hash,report,expires)
      values(p_code,h,p_report,t+interval '2 minutes') returning * into rec;
  else
    update private.factory_rooms set report=p_report,expires=t+interval '2 minutes'
      where code=p_code;
    update private.factory_relays set expires=t+interval '30 seconds'
      where room_id=rec.room_id and client=any(p_live);
  end if;
  return jsonb_build_object('id',rec.room_id,'paths',rec.paths);
end
$$;

-- Reservation is optional. Direct users never consume a relay slot. The four
-- leases are shared across rooms so simultaneous classes share one quota.
create function private.factory_join(p_code text, p_client uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  rec private.factory_rooms;
  answer jsonb;
  n integer;
begin
  select * into rec from private.factory_rooms where code=p_code and expires>clock_timestamp();
  if not found then return null; end if;
  answer := jsonb_build_object('id',rec.room_id,'report',rec.report);
  if p_client is null then return answer; end if;
  perform pg_advisory_xact_lock(7843, 1);
  select slot into n from private.factory_relays where room_id=rec.room_id and client=p_client;
  if n is null then
    select i into n from generate_series(1,4) i where not exists
      (select from private.factory_relays where slot=i and expires>clock_timestamp()) limit 1;
  end if;
  if n is not null then
    insert into private.factory_relays(slot,room_id,client,expires)
      values(n,rec.room_id,p_client,clock_timestamp()+interval '30 seconds')
      on conflict(slot) do update set room_id=excluded.room_id,client=excluded.client,expires=excluded.expires;
    answer := answer || jsonb_build_object('path',rec.paths[n]);
  end if;
  return answer;
end
$$;
create function public.factory_host(p_code text, p_key text, p_report jsonb, p_live uuid[], p_close boolean)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.factory_host(p_code,p_key,p_report,p_live,p_close) $$;
create function public.factory_join(p_code text, p_client uuid)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.factory_join(p_code,p_client) $$;

revoke execute on function public.factory_host(text,text,jsonb,uuid[],boolean), public.factory_join(text,uuid),
  private.factory_host(text,text,jsonb,uuid[],boolean), private.factory_join(text,uuid) from public;
grant execute on function public.factory_host(text,text,jsonb,uuid[],boolean), public.factory_join(text,uuid),
  private.factory_host(text,text,jsonb,uuid[],boolean), private.factory_join(text,uuid) to anon, authenticated;

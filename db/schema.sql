-- FRACTURE (open-source browser game): name + password accounts, cloud saves, leaderboard.
-- Tables live in a private schema the REST API does not expose. The public only gets the
-- security-definer functions below, callable with the publishable key.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists fracture;
revoke all on schema fracture from public, anon, authenticated;

create table if not exists fracture.players (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 16 and name ~ '^[A-Za-z0-9_-]+$'),
  name_key text not null unique,
  pass_hash text not null,
  created_at timestamptz not null default now(),
  save jsonb, save_at timestamptz,
  best_peak float8 not null default 0, best_depth int not null default 0,
  wins int not null default 0, runs int not null default 0
);
create index if not exists players_peak on fracture.players (best_peak desc);
create index if not exists players_depth on fracture.players (best_depth desc);
create table if not exists fracture.sessions (
  token_hash text primary key,
  player_id uuid not null references fracture.players(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create table if not exists fracture.runs (
  id bigserial primary key,
  player_id uuid not null references fracture.players(id) on delete cascade,
  character text not null, depth int not null, peak float8 not null, heat int not null,
  victory bool not null, seconds int not null, created_at timestamptz not null default now()
);
create table if not exists fracture.attempts (kind text not null, key text not null, at timestamptz not null default now(), ok bool not null);
create index if not exists attempts_k on fracture.attempts (kind, key, at);
alter table fracture.players enable row level security;
alter table fracture.sessions enable row level security;
alter table fracture.runs enable row level security;
alter table fracture.attempts enable row level security;

create or replace function fracture._ip() returns text language sql stable as $$
  select coalesce(split_part(current_setting('request.headers', true)::json->>'x-forwarded-for', ',', 1), 'unknown')
$$;
create or replace function fracture._new_session(p_player uuid) returns text language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare t text := translate(encode(gen_random_bytes(32), 'base64'), '+/=', '-_');
begin
  insert into sessions(token_hash, player_id, expires_at) values (encode(digest(t, 'sha256'), 'hex'), p_player, now() + interval '60 days');
  return t;
end $$;
create or replace function fracture._player(p_token text) returns uuid language sql stable security definer set search_path = fracture, extensions, pg_temp as $$
  select player_id from sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and expires_at > now()
$$;

create or replace function public.fracture_register(p_name text, p_pass text) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare k text := lower(coalesce(p_name, '')); pid uuid; ip text := fracture._ip();
begin
  if p_name is null or p_name !~ '^[A-Za-z0-9_-]{3,16}$' then raise exception 'Names are 3 to 16 letters, numbers, - or _'; end if;
  if k in ('admin','administrator','moderator','mod','fracture','system','root','support') then raise exception 'That name is reserved'; end if;
  if p_pass is null or char_length(p_pass) < 6 or char_length(p_pass) > 72 then raise exception 'Passwords are 6 to 72 characters'; end if;
  if (select count(*) from attempts where kind = 'reg' and key = ip and at > now() - interval '1 hour') >= 6 then raise exception 'Too many new names from here. Try again later'; end if;
  insert into attempts(kind, key, ok) values ('reg', ip, true);
  if exists (select 1 from players where name_key = k) then raise exception 'That name is taken'; end if;
  insert into players(name, name_key, pass_hash) values (p_name, k, crypt(p_pass, gen_salt('bf', 10))) returning id into pid;
  return json_build_object('token', fracture._new_session(pid), 'name', p_name);
end $$;

create or replace function public.fracture_login(p_name text, p_pass text) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare k text := lower(coalesce(p_name, '')); p fracture.players; ip text := fracture._ip();
begin
  if (select count(*) from attempts where kind = 'login' and key = k and not ok and at > now() - interval '10 minutes') >= 8
     or (select count(*) from attempts where kind = 'loginip' and key = ip and not ok and at > now() - interval '10 minutes') >= 30
  then raise exception 'Too many tries. Wait ten minutes'; end if;
  select * into p from players where name_key = k;
  if p.id is null or p.pass_hash <> crypt(coalesce(p_pass, ''), p.pass_hash) then
    insert into attempts(kind, key, ok) values ('login', k, false), ('loginip', ip, false);
    raise exception 'Wrong name or password';
  end if;
  insert into attempts(kind, key, ok) values ('login', k, true);
  delete from attempts where at < now() - interval '2 days';
  delete from sessions where expires_at < now();
  return json_build_object('token', fracture._new_session(p.id), 'name', p.name, 'save', p.save);
end $$;

create or replace function public.fracture_logout(p_token text) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
begin
  delete from sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  return json_build_object('ok', true);
end $$;

create or replace function public.fracture_get_save(p_token text) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare pid uuid := fracture._player(p_token); r record;
begin
  if pid is null then raise exception 'Signed out'; end if;
  select save, save_at into r from players where id = pid;
  return json_build_object('save', r.save, 'save_at', r.save_at);
end $$;

create or replace function public.fracture_put_save(p_token text, p_save jsonb) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare pid uuid := fracture._player(p_token); pk float8; dp int; w int; rn int;
begin
  if pid is null then raise exception 'Signed out'; end if;
  if p_save is null or jsonb_typeof(p_save) <> 'object' or pg_column_size(p_save) > 200000 then raise exception 'Save too large'; end if;
  pk := least(1e300, greatest(0, coalesce((case when jsonb_typeof(p_save->'peak') = 'number' then (p_save->>'peak')::float8 end), 0)));
  dp := least(100000, greatest(0, coalesce((case when jsonb_typeof(p_save->'deepest') = 'number' then (p_save->>'deepest')::numeric::int end), 0)));
  w  := least(100000, greatest(0, coalesce((case when jsonb_typeof(p_save->'wins') = 'number' then (p_save->>'wins')::numeric::int end), 0)));
  rn := least(1000000, greatest(0, coalesce((case when jsonb_typeof(p_save->'runs') = 'number' then (p_save->>'runs')::numeric::int end), 0)));
  update players set save = p_save, save_at = now(), best_peak = greatest(best_peak, pk), best_depth = greatest(best_depth, dp),
    wins = greatest(wins, w), runs = greatest(runs, rn) where id = pid;
  return json_build_object('ok', true, 'save_at', now());
end $$;

create or replace function public.fracture_submit_run(p_token text, p_run jsonb) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare pid uuid := fracture._player(p_token);
begin
  if pid is null then raise exception 'Signed out'; end if;
  if exists (select 1 from runs where player_id = pid and created_at > now() - interval '20 seconds') then raise exception 'Slow down'; end if;
  insert into runs(player_id, character, depth, peak, heat, victory, seconds) values (pid,
    left(coalesce(p_run->>'character', '?'), 32),
    least(100000, greatest(0, coalesce((p_run->>'depth')::numeric::int, 0))),
    least(1e300, greatest(0, coalesce((p_run->>'peak')::float8, 0))),
    least(100, greatest(0, coalesce((p_run->>'heat')::numeric::int, 0))),
    coalesce((p_run->>'victory')::bool, false),
    least(864000, greatest(0, coalesce((p_run->>'seconds')::numeric::int, 0))));
  return json_build_object('ok', true);
end $$;

create or replace function public.fracture_leaderboard(p_by text) returns json
language sql stable security definer set search_path = fracture, extensions, pg_temp as $$
  select coalesce(json_agg(t), '[]'::json) from (
    select name, best_peak, best_depth, wins from players
    where runs > 0
    order by case when p_by = 'depth' then best_depth::float8 else best_peak end desc, best_peak desc
    limit 50) t
$$;

revoke all on function fracture._ip(), fracture._new_session(uuid), fracture._player(text) from public, anon, authenticated;
revoke all on function public.fracture_register(text, text), public.fracture_login(text, text), public.fracture_logout(text),
  public.fracture_get_save(text), public.fracture_put_save(text, jsonb), public.fracture_submit_run(text, jsonb), public.fracture_leaderboard(text) from public;
grant execute on function public.fracture_register(text, text), public.fracture_login(text, text), public.fracture_logout(text),
  public.fracture_get_save(text), public.fracture_put_save(text, jsonb), public.fracture_submit_run(text, jsonb), public.fracture_leaderboard(text) to anon, authenticated;

-- ============ migration 2: fracture_accounts_hardening ============
-- Review fixes: failed attempts must persist (return errors, never raise after logging),
-- trust Cloudflare's client IP, byte-length passwords, constant-ish timing, plausible
-- leaderboard values, a moderation flag, saves that can't go backwards, faster boards.
alter table fracture.players add column if not exists hidden bool not null default false;
create index if not exists players_peak_live on fracture.players (best_peak desc) where runs > 0 and not hidden;
create index if not exists players_depth_live on fracture.players (best_depth desc, best_peak desc) where runs > 0 and not hidden;
create index if not exists sessions_exp on fracture.sessions (expires_at);

create or replace function fracture._ip() returns text language sql stable as $$
  select coalesce(
    nullif(current_setting('request.headers', true)::json->>'cf-connecting-ip', ''),
    nullif(trim(reverse(split_part(reverse(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', '')), ',', 1))), ''),
    'unknown')
$$;
revoke all on function fracture._ip() from public, anon, authenticated;

create or replace function public.fracture_register(p_name text, p_pass text) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare k text; pid uuid; ip text := fracture._ip();
begin
  if p_name is null or char_length(p_name) > 16 or p_name !~ '^[A-Za-z0-9_-]{3,16}$' then return json_build_object('error', 'Names are 3 to 16 letters, numbers, - or _'); end if;
  k := lower(p_name);
  if k in ('admin','administrator','moderator','mod','fracture','system','root','support','jawad','jawadjalal') then return json_build_object('error', 'That name is reserved'); end if;
  if p_pass is null or char_length(p_pass) < 6 or octet_length(p_pass) > 72 then return json_build_object('error', 'Passwords are 6 to 72 characters'); end if;
  if (select count(*) from attempts where kind = 'reg' and key = ip and at > now() - interval '1 hour') >= 6 then return json_build_object('error', 'Too many new names from here. Try again later'); end if;
  insert into attempts(kind, key, ok) values ('reg', ip, true);
  if exists (select 1 from players where name_key = k) then return json_build_object('error', 'That name is taken'); end if;
  insert into players(name, name_key, pass_hash) values (p_name, k, crypt(p_pass, gen_salt('bf', 10))) returning id into pid;
  return json_build_object('token', fracture._new_session(pid), 'name', p_name);
end $$;

create or replace function public.fracture_login(p_name text, p_pass text) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare k text := lower(left(coalesce(p_name, ''), 16)); p fracture.players; ip text := fracture._ip(); good bool;
begin
  if (select count(*) from attempts where kind = 'login' and key = k || '|' || ip and not ok and at > now() - interval '10 minutes') >= 8
     or (select count(*) from attempts where kind = 'loginip' and key = ip and not ok and at > now() - interval '10 minutes') >= 30
     or (select count(*) from attempts where kind = 'loginname' and key = k and not ok and at > now() - interval '10 minutes') >= 60
  then return json_build_object('error', 'Too many tries. Wait ten minutes'); end if;
  select * into p from players where name_key = k;
  -- always spend one bcrypt so unknown names take as long as known ones
  good := crypt(left(coalesce(p_pass, ''), 72), coalesce(p.pass_hash, '$2a$10$abcdefghijklmnopqrstuuJ0Ky1x4hJ0hEz6CqNmBm8b6f9q6GQpi')) = p.pass_hash;
  if p.id is null or not coalesce(good, false) then
    insert into attempts(kind, key, ok) values ('login', k || '|' || ip, false), ('loginip', ip, false), ('loginname', k, false);
    return json_build_object('error', 'Wrong name or password');
  end if;
  insert into attempts(kind, key, ok) values ('login', k || '|' || ip, true);
  delete from attempts where at < now() - interval '2 days';
  delete from sessions where expires_at < now();
  return json_build_object('token', fracture._new_session(p.id), 'name', p.name, 'save', p.save);
end $$;

create or replace function public.fracture_put_save(p_token text, p_save jsonb) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare pid uuid := fracture._player(p_token); pk float8; dp int; w int; rn int; old_runs int;
  num jsonb := '{}'::jsonb;
begin
  if pid is null then return json_build_object('error', 'Signed out'); end if;
  if p_save is null or jsonb_typeof(p_save) <> 'object' or pg_column_size(p_save) > 200000 then return json_build_object('error', 'Save too large'); end if;
  select runs into old_runs from players where id = pid;
  rn := least(1000000, greatest(0, coalesce((case when jsonb_typeof(p_save->'runs') = 'number' then (p_save->>'runs')::numeric::int end), 0)));
  if rn < old_runs then return json_build_object('error', 'Stale save', 'stale', true); end if;
  dp := least(100000, greatest(0, coalesce((case when jsonb_typeof(p_save->'deepest') = 'number' then (p_save->>'deepest')::numeric::int end), 0)));
  -- a peak hit can't sensibly exceed what the depth allows
  pk := least(power(10::float8, least(300, 24 + dp * 2.2)), greatest(0, coalesce((case when jsonb_typeof(p_save->'peak') = 'number' then (p_save->>'peak')::float8 end), 0)));
  w  := least(rn, greatest(0, coalesce((case when jsonb_typeof(p_save->'wins') = 'number' then (p_save->>'wins')::numeric::int end), 0)));
  update players set save = p_save, save_at = now(), best_peak = greatest(best_peak, pk), best_depth = greatest(best_depth, dp),
    wins = greatest(wins, w), runs = greatest(runs, rn) where id = pid;
  return json_build_object('ok', true, 'save_at', now());
end $$;

create or replace function public.fracture_get_save(p_token text) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare pid uuid := fracture._player(p_token); r record;
begin
  if pid is null then return json_build_object('error', 'Signed out'); end if;
  select save, save_at into r from players where id = pid;
  return json_build_object('save', r.save, 'save_at', r.save_at);
end $$;

create or replace function public.fracture_submit_run(p_token text, p_run jsonb) returns json
language plpgsql security definer set search_path = fracture, extensions, pg_temp as $$
declare pid uuid := fracture._player(p_token);
begin
  if pid is null then return json_build_object('error', 'Signed out'); end if;
  if exists (select 1 from runs where player_id = pid and created_at > now() - interval '20 seconds') then return json_build_object('error', 'Slow down'); end if;
  insert into runs(player_id, character, depth, peak, heat, victory, seconds) values (pid,
    left(coalesce(p_run->>'character', '?'), 32),
    least(100000, greatest(0, coalesce((p_run->>'depth')::numeric::int, 0))),
    least(1e300, greatest(0, coalesce((p_run->>'peak')::float8, 0))),
    least(100, greatest(0, coalesce((p_run->>'heat')::numeric::int, 0))),
    coalesce((p_run->>'victory')::bool, false),
    least(864000, greatest(0, coalesce((p_run->>'seconds')::numeric::int, 0))));
  delete from runs where player_id = pid and id not in (select id from runs where player_id = pid order by id desc limit 200);
  return json_build_object('ok', true);
end $$;

create or replace function public.fracture_leaderboard(p_by text) returns json
language plpgsql stable security definer set search_path = fracture, extensions, pg_temp as $$
begin
  if p_by = 'depth' then
    return (select coalesce(json_agg(t), '[]'::json) from (select name, best_peak, best_depth, wins from players where runs > 0 and not hidden order by best_depth desc, best_peak desc limit 50) t);
  end if;
  return (select coalesce(json_agg(t), '[]'::json) from (select name, best_peak, best_depth, wins from players where runs > 0 and not hidden order by best_peak desc limit 50) t);
end $$;

revoke all on function public.fracture_register(text, text), public.fracture_login(text, text), public.fracture_get_save(text),
  public.fracture_put_save(text, jsonb), public.fracture_submit_run(text, jsonb), public.fracture_leaderboard(text) from public;
grant execute on function public.fracture_register(text, text), public.fracture_login(text, text), public.fracture_get_save(text),
  public.fracture_put_save(text, jsonb), public.fracture_submit_run(text, jsonb), public.fracture_leaderboard(text) to anon, authenticated;

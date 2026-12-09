-- Fase 1: histórico de jugadores conectados (Steam).
-- Supabase pg_cron + pg_net piden el dato a la API pública de Steam cada 15 minutos.
-- No hace falta clave de Steam ni ningún secreto.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create table public.player_counts (
  id bigint generated always as identity primary key,
  recorded_at timestamptz not null,
  player_count integer not null check (player_count >= 0)
);

create index player_counts_recorded_at_idx on public.player_counts (recorded_at desc);

alter table public.player_counts enable row level security;
create policy "player_counts_public_read" on public.player_counts for select to anon, authenticated using (true);
grant select on public.player_counts to anon, authenticated;
grant all on public.player_counts to service_role;

-- Peticiones a Steam en curso (pg_net es asíncrono: la respuesta llega después).
create table public.steam_player_requests (
  request_id bigint primary key,
  requested_at timestamptz not null default now()
);
alter table public.steam_player_requests enable row level security;
revoke all on public.steam_player_requests from anon, authenticated;

-- 1) Lanza la petición a Steam. AppID de ROB RUN: 4262460.
create or replace function public.request_player_count()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid bigint;
begin
  select net.http_get(
    url := 'https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=4262460',
    timeout_milliseconds := 10000
  ) into rid;
  insert into public.steam_player_requests (request_id) values (rid);
end;
$$;

-- 2) Recoge las respuestas que ya han llegado y las guarda con la hora de la petición.
create or replace function public.collect_player_counts()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  with done as (
    delete from public.steam_player_requests r
    using net._http_response resp
    where resp.id = r.request_id
    returning r.requested_at, resp.status_code, resp.content
  )
  insert into public.player_counts (recorded_at, player_count)
  select requested_at, (content::jsonb #>> '{response,player_count}')::integer
  from done
  where status_code = 200
    and content like '{%'
    and (content::jsonb #>> '{response,result}') = '1';

  -- Peticiones sin respuesta tras 1 hora: se descartan.
  delete from public.steam_player_requests where requested_at < now() - interval '1 hour';
end;
$$;

revoke execute on function public.request_player_count() from public, anon, authenticated;
revoke execute on function public.collect_player_counts() from public, anon, authenticated;

select cron.schedule('steam-player-count-request', '*/15 * * * *', $$select public.request_player_count()$$);
select cron.schedule('steam-player-count-collect', '* * * * *', $$select public.collect_player_counts()$$);

-- Serie agregada para la gráfica: 24h (cada 15 min), 7d (por hora), 30d (cada 6 h).
create or replace function public.player_count_series(range_key text)
returns table (bucket timestamptz, avg_players integer, max_players integer)
language sql
stable
security invoker
set search_path = ''
as $$
  with cfg as (
    select
      case range_key when '7d' then interval '7 days' when '30d' then interval '30 days' else interval '24 hours' end as span,
      case range_key when '7d' then interval '1 hour' when '30d' then interval '6 hours' else interval '15 minutes' end as step
  )
  select
    date_bin(cfg.step, pc.recorded_at, timestamptz '2000-01-01') as bucket,
    round(avg(pc.player_count))::integer as avg_players,
    max(pc.player_count) as max_players
  from public.player_counts pc, cfg
  where pc.recorded_at >= now() - cfg.span
  group by 1
  order by 1;
$$;

grant execute on function public.player_count_series(text) to anon, authenticated;

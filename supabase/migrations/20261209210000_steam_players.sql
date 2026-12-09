-- Jugadores de Steam buscados en la web y sus horas en ROB RUN.
-- Solo datos públicos de Steam. Escritura únicamente desde el servidor (clave secreta).

create table public.steam_players (
  steam_id text primary key check (steam_id ~ '^[0-9]{17}$'),
  persona_name text not null,
  avatar_url text,
  profile_url text,
  account_created_at timestamptz,
  -- null = horas no disponibles (perfil o detalles de juego privados)
  playtime_minutes integer check (playtime_minutes >= 0),
  playtime_2weeks_minutes integer check (playtime_2weeks_minutes >= 0),
  -- false si el perfil o los detalles de juego son privados: no sale en el ranking
  is_public boolean not null default true,
  first_seen_at timestamptz not null default now(),
  last_checked_at timestamptz not null default now()
);

create index steam_players_ranking_idx
  on public.steam_players (playtime_minutes desc)
  where is_public and playtime_minutes is not null;

-- Una captura por jugador y día: permite dibujar la evolución de sus horas.
create table public.steam_playtime_snapshots (
  steam_id text not null references public.steam_players (steam_id) on delete cascade,
  recorded_on date not null default (now() at time zone 'utc')::date,
  playtime_minutes integer not null check (playtime_minutes >= 0),
  primary key (steam_id, recorded_on)
);

alter table public.steam_players enable row level security;
alter table public.steam_playtime_snapshots enable row level security;

create policy "Jugadores públicos visibles para todos"
  on public.steam_players for select
  to anon, authenticated
  using (is_public);

create policy "Capturas de jugadores públicos visibles para todos"
  on public.steam_playtime_snapshots for select
  to anon, authenticated
  using (exists (
    select 1 from public.steam_players p
    where p.steam_id = steam_playtime_snapshots.steam_id and p.is_public
  ));

revoke all on public.steam_players, public.steam_playtime_snapshots from anon, authenticated;
grant select on public.steam_players, public.steam_playtime_snapshots to anon, authenticated;

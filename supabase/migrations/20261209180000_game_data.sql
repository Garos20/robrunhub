-- Fase 1: datos del juego (armas y robos).
-- Regla del proyecto: si un dato no se conoce se deja en NULL y la web lo muestra como "pendiente".
-- Nunca se inventan números.

create type public.data_status as enum ('pendiente', 'verificado');
create type public.weapon_category as enum (
  'pistol', 'smg', 'rifle', 'shotgun', 'sniper', 'heavy', 'melee', 'throwable', 'other'
);
create type public.risk_level as enum ('low', 'medium', 'high', 'extreme');

-- Mantiene updated_at al día.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── Armas ────────────────────────────────────────────────────────────────
create table public.weapons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_en text not null,
  name_es text,
  category public.weapon_category,
  damage numeric check (damage >= 0),
  fire_rate numeric check (fire_rate >= 0),        -- disparos por minuto
  magazine_size integer check (magazine_size >= 0),
  reload_time numeric check (reload_time >= 0),    -- segundos
  range numeric check (range >= 0),                -- metros
  price integer check (price >= 0),
  description_en text,
  description_es text,
  image_url text,
  source_url text,                                 -- de dónde sale el dato
  status public.data_status not null default 'pendiente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger weapons_set_updated_at
  before update on public.weapons
  for each row execute function public.set_updated_at();

-- ── Robos ────────────────────────────────────────────────────────────────
create table public.heists (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_en text not null,
  name_es text,
  loot_min integer check (loot_min >= 0),
  loot_max integer check (loot_max >= 0),
  risk public.risk_level,
  players_min integer check (players_min >= 1),
  players_max integer check (players_max >= 1),
  players_recommended integer check (players_recommended >= 1),
  duration_minutes integer check (duration_minutes >= 0),
  description_en text,
  description_es text,
  image_url text,
  source_url text,
  status public.data_status not null default 'pendiente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint heists_loot_range check (loot_min is null or loot_max is null or loot_min <= loot_max),
  constraint heists_players_range check (players_min is null or players_max is null or players_min <= players_max)
);

create trigger heists_set_updated_at
  before update on public.heists
  for each row execute function public.set_updated_at();

-- ── Seguridad ────────────────────────────────────────────────────────────
-- Lectura pública. Escritura solo desde el servidor con la clave secreta
-- (panel de administración), que salta RLS: no hay políticas de escritura.
alter table public.weapons enable row level security;
alter table public.heists enable row level security;

create policy "weapons_public_read" on public.weapons for select to anon, authenticated using (true);
create policy "heists_public_read" on public.heists for select to anon, authenticated using (true);

grant select on public.weapons, public.heists to anon, authenticated;
grant all on public.weapons, public.heists to service_role;

-- Mapa del botín: qué se encuentra en cada distrito y edificio (datos abiertos de ROB RUN Wiki).
-- Sin coordenadas: el mapa de la web es un esquema propio.

-- Tipos de botín y los objetos del catálogo que encajan con cada uno
create table public.loot_groups (
  key text primary key,
  name_en text not null,
  name_es text not null,
  sort smallint not null default 0,
  item_prefixes text[] not null default '{}',
  item_category text
);

-- Puntos de botín agrupados por distrito, edificio (= robo) y tipo
create table public.map_loot (
  id bigint generated always as identity primary key,
  district text not null,
  heist_slug text references public.heists (slug) on delete cascade,
  loot_group text not null references public.loot_groups (key) on delete cascade,
  points integer not null check (points > 0),
  unique nulls not distinct (district, heist_slug, loot_group)
);

alter table public.loot_groups enable row level security;
alter table public.map_loot enable row level security;

create policy "Tipos de botín visibles para todos" on public.loot_groups for select to anon, authenticated using (true);
create policy "Mapa del botín visible para todos" on public.map_loot for select to anon, authenticated using (true);

revoke all on public.loot_groups, public.map_loot from anon, authenticated;
grant select on public.loot_groups, public.map_loot to anon, authenticated;
grant select, insert, update, delete on public.loot_groups, public.map_loot to service_role;

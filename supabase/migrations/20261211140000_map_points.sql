-- Mapa interactivo: cada punto de botín con su posición y lugares de interés (venta, servicios, golpes).
-- Datos de ROB RUN Wiki (city-data.json), coordenadas usadas con su permiso. Posiciones en el sistema de su mapa.

create table public.map_points (
  id text primary key,
  cls text not null,
  x real not null,
  y real not null,
  name_en text not null,
  name_es text not null,
  district text not null,
  heist_slug text references public.heists (slug) on delete set null,
  loot_group text references public.loot_groups (key) on delete set null,
  -- [{ item, wiki_id, name_en, name_es, min, max, steps_min, steps_max }]
  loot jsonb not null default '[]'
);

create table public.map_pois (
  id text primary key,
  kind text not null,
  layer text not null,
  district text,
  x real not null,
  y real not null,
  name_en text not null,
  name_es text not null,
  description_en text,
  description_es text,
  special_job_en text,
  special_job_es text,
  heist_slug text references public.heists (slug) on delete set null,
  confirmed boolean not null default false,
  loot jsonb not null default '[]',
  refills jsonb not null default '[]',
  keys jsonb not null default '[]',
  activities jsonb not null default '[]'
);

create index map_points_heist_idx on public.map_points (heist_slug);

alter table public.map_points enable row level security;
alter table public.map_pois enable row level security;

create policy "Puntos del mapa visibles para todos" on public.map_points for select to anon, authenticated using (true);
create policy "Lugares del mapa visibles para todos" on public.map_pois for select to anon, authenticated using (true);

revoke all on public.map_points, public.map_pois from anon, authenticated;
grant select on public.map_points, public.map_pois to anon, authenticated;
grant select, insert, update, delete on public.map_points, public.map_pois to service_role;

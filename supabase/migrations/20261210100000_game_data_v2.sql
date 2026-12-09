-- Esquema v2 de los datos del juego, ajustado a lo que publican las fuentes (versión 0.7.0):
-- · Armas: una fila por arma + sus versiones Mk1/Mk2/Mk3 en weapon_marks.
-- · Robos: zona, equipo, tiempo y botín garantizado (no hay datos públicos de riesgo ni jugadores).
-- Las tablas estaban vacías: se pueden cambiar columnas sin migrar datos.

-- ── Armas ───────────────────────────────────────────────────────────────
alter table public.weapons
  drop column damage,
  drop column fire_rate,
  drop column magazine_size,
  drop column reload_time,
  drop column range,
  drop column price,
  add column pellets smallint not null default 1 check (pellets between 1 and 20),
  add column buy_price integer check (buy_price >= 0),
  -- false = precio de una sola fuente (se muestra como aproximado)
  add column buy_price_confirmed boolean not null default false,
  add column loot_only boolean not null default false,
  add column beginner_pick boolean not null default false;

create table public.weapon_marks (
  weapon_id uuid not null references public.weapons (id) on delete cascade,
  mark smallint not null check (mark between 1 and 3),
  damage numeric(6, 2) check (damage >= 0),
  headshot_damage numeric(6, 2) check (headshot_damage >= 0),
  rpm numeric(7, 2) check (rpm > 0),
  magazine smallint check (magazine > 0),
  range_m smallint check (range_m >= 0),
  -- coste único de investigación; 0 = gratis; null = desconocido o no se investiga
  research_cost integer check (research_cost >= 0),
  -- nivel de distrito necesario: 0 = ninguno; null = desconocido
  district_tier smallint check (district_tier between 0 and 3),
  primary key (weapon_id, mark)
);

alter table public.weapon_marks enable row level security;
create policy "Versiones de armas visibles para todos"
  on public.weapon_marks for select to anon, authenticated using (true);
revoke all on public.weapon_marks from anon, authenticated;
grant select on public.weapon_marks to anon, authenticated;
grant all on public.weapon_marks to service_role;

-- ── Robos ───────────────────────────────────────────────────────────────
alter table public.heists
  drop column risk,
  drop column players_min,
  drop column players_max,
  drop column players_recommended,
  drop column duration_minutes,
  add column district text,
  add column time_seconds integer check (time_seconds >= 0),
  -- equipo: id_card, drill, mini_drill, keycard, room_key, safe_key, glass_cutter, jammer
  add column gear text[] not null default '{}',
  add column notes_en text,
  add column notes_es text;

drop type public.risk_level;

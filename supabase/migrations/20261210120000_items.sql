-- Catálogo de objetos del juego (datos abiertos de ROB RUN Wiki, archivos del juego v0.7.0).

create table public.items (
  id uuid primary key default gen_random_uuid(),
  game_id text not null unique,          -- identificador del juego, p. ej. "dp9_m1"
  slug text not null unique,
  name_en text not null,
  name_es text,
  category text not null,
  rarity text check (rarity in ('common', 'uncommon', 'epic', 'legendary', 'exotic')),
  fence_min integer check (fence_min >= 0),
  fence_max integer check (fence_max >= 0),
  image_url text,
  source_url text,
  weapon_id uuid references public.weapons (id) on delete set null,
  weapon_mark smallint check (weapon_mark between 1 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint items_fence_range check (fence_min is null or fence_max is null or fence_min <= fence_max)
);

create index items_category_idx on public.items (category);
create index items_weapon_idx on public.items (weapon_id);

create trigger items_set_updated_at
  before update on public.items
  for each row execute function public.set_updated_at();

alter table public.items enable row level security;
create policy "Objetos visibles para todos"
  on public.items for select to anon, authenticated using (true);
revoke all on public.items from anon, authenticated;
grant select on public.items to anon, authenticated;
grant all on public.items to service_role;

-- Icono de cada versión de un arma.
alter table public.weapon_marks add column image_url text;

-- Servidores del juego que alguien ha buscado en la web (datos de ROB RUN Status, CC BY 4.0).
-- Lista comunitaria: crece con cada búsqueda. Escritura solo desde el servidor (clave secreta).
create table public.game_servers (
  id text primary key check (id ~ '^(EU|US) [0-9]{1,5}$'),
  region text not null check (region in ('EU', 'US')),
  opened_at timestamptz not null,
  next_wipe_at timestamptz not null,
  exact boolean not null default true,
  first_seen_at timestamptz not null default now(),
  last_checked_at timestamptz not null default now()
);

create index game_servers_wipe_idx on public.game_servers (next_wipe_at desc);

alter table public.game_servers enable row level security;

create policy "Servidores visibles para todos"
  on public.game_servers for select
  to anon, authenticated
  using (true);

revoke all on public.game_servers from anon, authenticated;
grant select on public.game_servers to anon, authenticated;
grant select, insert, update, delete on public.game_servers to service_role;

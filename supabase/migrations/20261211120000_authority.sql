-- Descripción de los objetos (de momento, los tatuajes) y escalera de autoridad de la prisión.
alter table public.items
  add column description_en text,
  add column description_es text;

-- Cada escalón: años de autoridad (#) que pide, el tatuaje que ofrece el tatuador,
-- la máscara de recompensa (si hay) y lo que se desbloquea en el árbol de envíos de Larry.
create table public.authority_steps (
  years smallint primary key check (years > 0),
  tattoo_id text references public.items (game_id) on delete set null,
  mask_name_en text,
  mask_name_es text,
  mask_rarity text,
  mask_image text,
  unlocks jsonb not null default '[]'::jsonb
);

alter table public.authority_steps enable row level security;

create policy "Escalera de autoridad visible para todos"
  on public.authority_steps for select
  to anon, authenticated
  using (true);

revoke all on public.authority_steps from anon, authenticated;
grant select on public.authority_steps to anon, authenticated;
grant select, insert, update, delete on public.authority_steps to service_role;

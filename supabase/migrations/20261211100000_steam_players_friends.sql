-- El ranking crece con los amigos (con ROB RUN y perfil público) de los jugadores buscados.
alter table public.steam_players
  add column source text not null default 'search' check (source in ('search', 'friend')),
  add column friends_scanned_at timestamptz;

create index steam_players_friends_pending_idx
  on public.steam_players (playtime_minutes desc nulls last)
  where friends_scanned_at is null and is_public;

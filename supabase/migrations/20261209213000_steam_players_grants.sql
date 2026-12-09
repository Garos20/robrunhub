-- El servidor (clave secreta = rol service_role) escribe los jugadores y sus capturas.
grant select, insert, update, delete on public.steam_players, public.steam_playtime_snapshots to service_role;

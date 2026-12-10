-- Nivel del objeto cuando el juego usa el mismo nombre para varios (p. ej. Ventilador 1/2/3).
alter table public.items add column level smallint check (level between 1 and 9);

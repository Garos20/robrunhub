# Datos semilla

Datos del juego (armas, robos) que se cargan en la base de datos con `supabase/seed/game_data.sql`.

Reglas:
- Solo datos confirmados, con `source_url` indicando de dónde salen.
- Si un dato no se conoce, se deja en `NULL` y la fila queda con `status = 'pendiente'`.
- Nunca se inventan números.

El panel de administración (`/admin`) edita estos mismos datos en la base de datos.

# Datos semilla

`game_data.json` contiene las armas (con sus versiones Mk1–Mk3) y los robos de ROB RUN.

- Solo se incluyen datos en los que coinciden **dos o más fuentes** (ver `_info.sources`).
- Lo que no se conoce va como `null` y la web lo muestra como **«Pendiente»**. Nunca se inventan números.
- `buy_price_confirmed: false` = precio de una sola fuente: se muestra como aproximado.
- Un robo con `notes_*` (cifra en disputa) se carga como `pendiente`.

Cargar o actualizar en Supabase (necesita `SUPABASE_SERVICE_ROLE_KEY` en `.env.local`):

```bash
pnpm db:seed
```

Es idempotente: se puede ejecutar tantas veces como haga falta.

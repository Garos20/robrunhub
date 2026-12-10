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

## Objetos (`items.json`)

Catálogo de 533 objetos sacado de los datos abiertos de [ROB RUN Wiki](https://robrunwiki.com/en/data/)
(`items.csv`, archivos del juego v0.7.0). Condición de uso: citar «ROB RUN Wiki» con enlace a la
página de cada objeto (la web lo hace en cada ficha). Se excluyen las categorías NPC y muebles.

Los iconos están en `public/items/<game_id>.webp`: son imágenes del juego (© Kefir), descargadas de
`robrunwiki.com/icons/` y convertidas a WebP. Los fondos de `public/backgrounds/` son capturas
oficiales de la página de Steam.

`pnpm db:seed` carga también los objetos y enlaza cada versión de arma con su objeto (precio del
perista e icono).

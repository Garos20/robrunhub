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

### Correcciones del catálogo (diciembre 2026)
- Tatuajes y chatarra pasan a categorías propias (`tattoos`, `junk`); desaparece `misc`.
- Se retiran 6 entradas internas del juego que no son objetos (ver `_info.excluded` en `items.json`).
- `level`: cuando varios objetos de la misma categoría se llaman igual, el número final de su id es su nivel.
- `name_es`: traducción propia de RobRun Hub (no oficial). El nombre original sigue en `name_en`.
- Las llaves y herramientas se relacionan con los robos por `ITEM_GEAR` (`src/lib/types/items.ts`) y el equipo de cada robo.

### Escalera de autoridad (`authority.json`)
- Escalones de la prisión: años de autoridad (#), tatuaje que ofrece el tatuador, máscara de recompensa y desbloqueos de envíos.
- Fuente: ROB RUN Wiki (https://robrunwiki.com/en/tools/authority/). Imágenes en `public/authority/`.
- Las dos «Eagle» se distinguen por su descripción: grade_9 = 60 años (nivel 1), grade_5 = 120 años (nivel 2).
- `Smile` y `Prayer` existen en el juego pero no están en la escalera: se muestran como pendientes.

## map.json — Mapa del botín

- **Fuente:** datos abiertos de [ROB RUN Wiki](https://robrunwiki.com/en/data/) (`map-points.csv`, versión 0.7.0). Se cita en la página Mapa.
- **Qué guardamos:** 927 puntos de botín agrupados por distrito, edificio (= `heists.slug`) y tipo de botín (`groups`, 23 tipos traducidos). `heist_slug: null` = en la calle.
- **Qué no guardamos:** coordenadas ni el mapa de la wiki (no se pueden copiar). El mapa de la web (/map) es un dibujo propio, no a escala; las posiciones están en src/lib/map-layout.ts.
- **Objetos de cada tipo:** `item_prefixes` (prefijos de `game_id`) o `item_category` (categoría entera). Es una relación aproximada: un tipo de botín dice qué clase de objetos sale ahí, no la probabilidad de cada uno.
- Tablas: `loot_groups` y `map_loot`. Se cargan con `pnpm db:seed`.

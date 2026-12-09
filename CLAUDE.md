# RobRun Hub — Instrucciones del proyecto

Web de la comunidad para **Rob Run** (juego multijugador de crimen de Kefir, Steam).
No es una wiki: es un hub con estadísticas en vivo, herramientas y contenido de la comunidad.

## Decisiones fijas (no cambiar sin preguntar)
- **Framework:** Next.js (App Router) + TypeScript estricto
- **Estilos:** Tailwind CSS + shadcn/ui. Tema oscuro por defecto, estética "crimen/noche" (negro, gris carbón, acento ámbar/dorado tipo botín)
- **Base de datos y cuentas:** Supabase (Postgres + Auth con Discord y Steam/Google)
- **Hosting:** Vercel. Tareas programadas con **Supabase pg_cron** (Vercel Hobby solo permite crons diarios)
- **Idiomas:** español e inglés desde el día 1 (next-intl). Nunca escribir texto fijo en componentes: todo va en `messages/es.json` y `messages/en.json`
- **Gráficas:** Recharts
- **Gestor de paquetes:** pnpm

## Reglas de trabajo
- Trabajar por fases (abajo). No empezar una fase sin terminar y probar la anterior.
- Antes de cada fase: resumir el plan en 5-10 líneas y esperar mi OK.
- Al terminar cada fase: `pnpm build` sin errores, commit con mensaje claro, y decirme qué probar.
- Los datos del juego (armas, robos, vehículos) viven en la base de datos, con un archivo semilla en `supabase/seed/`. Nunca dentro de los componentes.
- Si un dato del juego no se conoce, dejar el campo vacío y marcarlo `pendiente`. Nunca inventar números.
- Secretos (claves de Steam y Supabase) solo en `.env.local`, nunca en el repo. Mantener un `.env.example` al día.
- Diseño adaptado a móvil en todas las páginas.

## Fases

### Fase 0 — Base
Repo, Next.js, Tailwind, shadcn, next-intl, conexión con Supabase, layout (cabecera, menú, pie, selector de idioma), despliegue inicial en Vercel.

### Fase 1 — Lanzamiento
- **Inicio:** jugadores conectados ahora (Steam Web API `ISteamUserStats/GetNumberOfCurrentPlayers`), gráfica de jugadores de las últimas 24 h / 7 días / 30 días, últimas noticias y parches (`ISteamNews/GetNewsForApp`)
- **Cron** cada 15 min que guarda el número de jugadores en la tabla `player_counts`
- **Base de datos de armas:** lista con filtros y orden, ficha de cada arma
- **Comparador de armas:** elegir 2-3 armas y ver sus stats lado a lado
- **Robos:** lista con botín, riesgo, número de jugadores recomendado
- Panel de administración sencillo (solo para mi cuenta) para editar los datos del juego

### Fase 2 — Herramientas
- Calculadora de botín/ganancias por hora
- Tier lists votadas por la comunidad
- Mapa interactivo con puntos de interés

### Fase 3 — Comunidad
- Cuentas (Discord / Steam)
- Perfiles, envío de builds y guías, votos y comentarios
- Clanes: página de clan, miembros, ranking
- Moderación: reportes y cola de aprobación

## Pendiente de confirmar
- ~~AppID de Rob Run en Steam~~ → confirmado: **4262460**
- Nombre final y dominio de la web

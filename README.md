# RobRun Hub

Hub de la comunidad de **Rob Run**: jugadores en vivo, armas, robos y herramientas.
Las instrucciones del proyecto y las fases están en [CLAUDE.md](CLAUDE.md).

- **Web:** https://robrunhub.vercel.app (se despliega sola con cada push a `main`)
- **Repo:** https://github.com/Garos20/robrunhub

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript estricto · Tailwind CSS 4 + shadcn/ui (Base UI) · next-intl (es/en) · Supabase · Vercel · pnpm

## Arrancar en local

```bash
pnpm install
cp .env.example .env.local   # y rellena las claves
pnpm dev                     # http://localhost:3000 → redirige a /es
```

- `pnpm build`: compilación de producción
- `pnpm lint`: ESLint
- `pnpm db:push`: aplica las migraciones de `supabase/migrations` (necesita `SUPABASE_DB_URL` en `.env.local`)
- `GET /api/health`: comprueba la conexión con Supabase

## Cómo funciona

- **Jugadores en vivo y noticias:** Steam Web API (sin clave), cacheadas en el servidor 1 min y 15 min.
- **Histórico de jugadores:** `pg_cron` en Supabase pide el dato a Steam cada 15 min (`pg_net`) y lo guarda en `player_counts`. La gráfica lee la función `player_count_series`.
- **Datos del juego:** tablas `weapons` y `heists`. Lectura pública (RLS), escritura solo desde el servidor con la clave secreta. Lo que no se sabe se deja vacío y se muestra como «Pendiente».
- **Jugadores:** búsqueda por perfil de Steam (`STEAM_API_KEY`), ficha con horas y ranking. Tablas `steam_players` y `steam_playtime_snapshots`; Vercel Cron (`vercel.json`) las actualiza cada día con `CRON_SECRET`.
- **Servidores:** estado, informes y wipes de [ROB RUN Status](https://robrunstatus.com/data) (CC BY 4.0, hay que citarlos).
- **Panel `/admin`:** entrada con enlace mágico por email, solo para `ADMIN_EMAIL`. Al guardar se invalida la caché de la web al momento.

### Variables en Vercel

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STEAM_API_KEY`, `CRON_SECRET`, `ADMIN_EMAIL` (y opcionalmente `STEAM_APP_ID`). `SUPABASE_DB_URL` solo hace falta en local.

## Estructura

```
messages/            textos es/en (nunca texto fijo en componentes)
src/app/[locale]/    páginas por idioma
src/components/      layout/, home/, weapons/, heists/, admin/, game/, ui/ (shadcn)
src/i18n/            routing, navegación y config de next-intl
src/lib/             data/ (consultas con caché), steam.ts, supabase/ (clientes), types/
src/proxy.ts         idioma + refresco de sesión en /admin (antes "middleware")
scripts/db-push.mjs  aplica migraciones
supabase/            migraciones y datos semilla
```

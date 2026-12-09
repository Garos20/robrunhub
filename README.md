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
- `GET /api/health`: comprueba la conexión con Supabase

## Estructura

```
messages/            textos es/en (nunca texto fijo en componentes)
src/app/[locale]/    páginas por idioma
src/components/      layout/ (cabecera, pie, menú), ui/ (shadcn)
src/i18n/            routing, navegación y config de next-intl
src/lib/supabase/    clientes de navegador, servidor y admin
src/proxy.ts         detección de idioma (antes "middleware")
supabase/            migraciones y datos semilla
```

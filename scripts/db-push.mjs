// Aplica las migraciones de supabase/migrations a la base de datos de Supabase.
// Uso: pnpm db:push   (lee SUPABASE_DB_URL de .env.local; nunca se imprime)
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("Falta SUPABASE_DB_URL en .env.local (ver .env.example).");
  process.exit(1);
}
// pnpm indica su propio ejecutable: así no hace falta pasar la URL por una shell.
const pnpm = process.env.npm_execpath;
if (!pnpm) {
  console.error("Ejecuta este script con: pnpm db:push");
  process.exit(1);
}

const args = ["dlx", "supabase", "db", "push", "--remote", url, "--include-all", ...process.argv.slice(2)];
const result = pnpm.endsWith(".js") || pnpm.endsWith(".cjs") || pnpm.endsWith(".mjs")
  ? spawnSync(process.execPath, [pnpm, ...args], { stdio: "inherit" })
  : spawnSync(pnpm, args, { stdio: "inherit" });
process.exit(result.status ?? 1);

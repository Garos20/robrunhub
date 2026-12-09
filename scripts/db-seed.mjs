// Carga supabase/seed/game_data.json en Supabase (armas, versiones y robos).
// Uso: pnpm db:seed   (lee la URL y la clave secreta de .env.local; nunca se imprimen)
// Es idempotente: actualiza por "slug" y reemplaza las versiones Mk de cada arma.
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}

const seed = JSON.parse(readFileSync("supabase/seed/game_data.json", "utf8"));
const db = createClient(url, key, { auth: { persistSession: false } });

function fail(what, error) {
  console.error(`Error en ${what}: ${error.message}`);
  process.exit(1);
}

// ── Armas ──
for (const { marks, ...weapon } of seed.weapons) {
  const row = { name_es: null, status: "verificado", ...weapon };
  const { data, error } = await db.from("weapons").upsert(row, { onConflict: "slug" }).select("id").single();
  if (error) fail(`arma ${weapon.slug}`, error);
  const { error: delError } = await db.from("weapon_marks").delete().eq("weapon_id", data.id);
  if (delError) fail(`versiones de ${weapon.slug}`, delError);
  const { error: insError } = await db.from("weapon_marks").insert(marks.map((m) => ({ ...m, weapon_id: data.id })));
  if (insError) fail(`versiones de ${weapon.slug}`, insError);
}
console.log(`Armas: ${seed.weapons.length}`);

// ── Robos ── (los que tienen nota de disputa quedan como "pendiente")
const heists = seed.heists.map((h) => ({
  notes_en: null,
  notes_es: null,
  status: h.notes_es ? "pendiente" : "verificado",
  ...h,
}));
const { error: heistError } = await db.from("heists").upsert(heists, { onConflict: "slug" });
if (heistError) fail("robos", heistError);
console.log(`Robos: ${heists.length}`);

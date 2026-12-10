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

// ── Objetos ── (catálogo de ROB RUN Wiki; se enlazan con las armas por el id del juego)
const itemSeed = JSON.parse(readFileSync("supabase/seed/items.json", "utf8"));
const { data: weaponRows, error: wError } = await db.from("weapons").select("id, slug, source_url");
if (wError) fail("armas para objetos", wError);
// p. ej. source_url ".../items/dp9_m1/" → prefijo "dp9"
const prefixes = weaponRows.flatMap((w) => {
  const m = w.source_url?.match(/items\/([a-z0-9]+)_m\d\/?$/);
  return m ? [{ id: w.id, prefix: m[1] }] : [];
});
const items = itemSeed.items.map((item) => {
  // "dp9_m1" o "weapon_dp9_mk2"
  const m = item.game_id.match(/^(?:weapon_)?([a-z0-9]+)_mk?(\d)$/);
  const weapon = m && prefixes.find((p) => p.prefix === m[1]);
  return {
    name_es: null,
    level: null,
    description_en: null,
    description_es: null,
    ...item,
    weapon_id: weapon ? weapon.id : null,
    weapon_mark: weapon ? Number(m[2]) : null,
  };
});
for (let i = 0; i < items.length; i += 200) {
  const { error } = await db.from("items").upsert(items.slice(i, i + 200), { onConflict: "game_id" });
  if (error) fail("objetos", error);
}
console.log(`Objetos: ${items.length} (${items.filter((i) => i.weapon_id).length} enlazados con armas)`);

// Quitar los objetos que ya no están en la semilla (entradas internas retiradas)
const { data: existing, error: exError } = await db.from("items").select("game_id");
if (exError) fail("objetos existentes", exError);
const keep = new Set(items.map((i) => i.game_id));
const stale = existing.map((r) => r.game_id).filter((id) => !keep.has(id));
for (let i = 0; i < stale.length; i += 100) {
  const { error } = await db.from("items").delete().in("game_id", stale.slice(i, i + 100));
  if (error) fail("borrar objetos retirados", error);
}
if (stale.length) console.log(`Objetos retirados: ${stale.length}`);

// Icono de cada versión de arma
let marksWithIcon = 0;
for (const item of items.filter((i) => i.weapon_id && i.image_url)) {
  const { error } = await db
    .from("weapon_marks")
    .update({ image_url: item.image_url })
    .eq("weapon_id", item.weapon_id)
    .eq("mark", item.weapon_mark);
  if (error) fail("icono de versión", error);
  marksWithIcon++;
}
console.log(`Iconos de versiones de arma: ${marksWithIcon}`);

// Imagen principal de cada arma = icono de su primera versión
for (const w of weaponRows) {
  const icon = items
    .filter((i) => i.weapon_id === w.id && i.image_url)
    .sort((a, b) => a.weapon_mark - b.weapon_mark)[0]?.image_url;
  if (!icon) continue;
  const { error } = await db.from("weapons").update({ image_url: icon }).eq("id", w.id);
  if (error) fail(`imagen de ${w.slug}`, error);
}

// ── Escalera de autoridad ── (tatuajes y máscara de la prisión; después de los objetos)
const authority = JSON.parse(readFileSync("supabase/seed/authority.json", "utf8"));
const { error: delAuth } = await db.from("authority_steps").delete().gt("years", 0);
if (delAuth) fail("borrar escalera de autoridad", delAuth);
const { error: authError } = await db.from("authority_steps").insert(authority.steps);
if (authError) fail("escalera de autoridad", authError);
console.log(`Escalera de autoridad: ${authority.steps.length} escalones (${authority.steps.filter((s) => s.tattoo_id).length} tatuajes)`);

// ── Mapa del botín ── (después de los robos: cada edificio es un robo)
const map = JSON.parse(readFileSync("supabase/seed/map.json", "utf8"));
await db.from("map_points").delete().neq("id", "");
const { error: delLoot } = await db.from("map_loot").delete().gt("points", 0);
if (delLoot) fail("borrar mapa del botín", delLoot);
const { error: delGroups } = await db.from("loot_groups").delete().neq("key", "");
if (delGroups) fail("borrar tipos de botín", delGroups);
const { error: groupError } = await db.from("loot_groups").insert(map.groups);
if (groupError) fail("tipos de botín", groupError);
const { error: lootError } = await db.from("map_loot").insert(map.loot);
if (lootError) fail("mapa del botín", lootError);
console.log(`Mapa del botín: ${map.loot.reduce((s, l) => s + l.points, 0)} puntos en ${map.loot.length} filas (${map.groups.length} tipos)`);

// Puntos exactos y lugares de interés
const { error: delPoints } = await db.from("map_points").delete().neq("id", "");
if (delPoints) fail("borrar puntos del mapa", delPoints);
const { error: delPois } = await db.from("map_pois").delete().neq("id", "");
if (delPois) fail("borrar lugares del mapa", delPois);
for (let i = 0; i < map.points.length; i += 500) {
  const { error } = await db.from("map_points").insert(map.points.slice(i, i + 500));
  if (error) fail("puntos del mapa", error);
}
const { error: poiError } = await db.from("map_pois").insert(map.pois);
if (poiError) fail("lugares del mapa", poiError);
console.log(`Mapa: ${map.points.length} puntos y ${map.pois.length} lugares`);

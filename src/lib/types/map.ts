// Mapa interactivo de Looty Bay (ver supabase/migrations/*_map_*.sql).
// Posiciones de ROB RUN Wiki (con su permiso), en el sistema de coordenadas de su mapa.
import type { Item } from "./items";

export type LootGroup = {
  key: string;
  name_en: string;
  name_es: string;
  sort: number;
  item_prefixes: string[];
  item_category: string | null;
};

/** Lo que puede salir en un punto de botín. `item` = game_id de nuestro catálogo (null si no está). */
export type PointLoot = {
  item: string | null;
  name_en: string;
  name_es: string | null;
  min: number;
  max: number;
  steps_min: number | null;
  steps_max: number | null;
};

export type MapPoint = {
  id: string;
  cls: string;
  x: number;
  y: number;
  name_en: string;
  name_es: string;
  district: string;
  heist_slug: string | null;
  loot: PointLoot[];
};

export type PoiKey = {
  name_en: string;
  name_es: string;
  item: string;
  opens: "room" | "safe" | "vault" | string;
  safes: number;
  cabinets: number;
  boxes: number;
  computers: number;
  mini_drills: number;
  usb: number;
  inside: string[];
  note_en: string | null;
  note_es: string | null;
};

export type PoiActivity = {
  title_en: string;
  title_es: string;
  need: string[];
  get: string | null;
  steps: { title_en: string; title_es: string; text_en: string; text_es: string }[];
};

export type MapPoi = {
  id: string;
  kind: string;
  layer: string;
  district: string | null;
  x: number;
  y: number;
  name_en: string;
  name_es: string;
  description_en: string | null;
  description_es: string | null;
  special_job_en: string | null;
  special_job_es: string | null;
  heist_slug: string | null;
  confirmed: boolean;
  loot: string[];
  refills: { item: string; points: number }[];
  keys: PoiKey[];
  activities: PoiActivity[];
};

/** Datos del robo que muestra el panel de un edificio. */
export type MapHeist = {
  slug: string;
  loot_min: number | null;
  loot_max: number | null;
  time_seconds: number | null;
  gear: string[];
};

/** Lo que el mapa necesita de cada objeto del catálogo. */
export type MapItem = Pick<Item, "slug" | "game_id" | "category" | "name_en" | "name_es" | "rarity" | "image_url" | "fence_max">;

export type MapData = { points: MapPoint[]; pois: MapPoi[] };

export const lootGroupName = (g: Pick<LootGroup, "name_en" | "name_es">, locale: string) =>
  locale === "es" ? g.name_es : g.name_en;

export const localName = (o: { name_en: string; name_es: string | null }, locale: string) =>
  (locale === "es" && o.name_es) || o.name_en;

/** ¿Encaja el objeto con este tipo de botín? (por categoría o por prefijo de su id del juego) */
export function itemInGroup(item: Pick<Item, "game_id" | "category">, group: LootGroup) {
  if (group.item_category) return item.category === group.item_category;
  return group.item_prefixes.some((p) => item.game_id === p || item.game_id.startsWith(`${p}_`));
}

// Mapa del botín (ver supabase/migrations/*_map_loot.sql). Sin coordenadas: el mapa es un esquema propio.
import type { Item } from "./items";

export type LootGroup = {
  key: string;
  name_en: string;
  name_es: string;
  sort: number;
  item_prefixes: string[];
  item_category: string | null;
};

export type MapLoot = {
  district: string;
  /** Edificio (= robo de la web); null = en la calle. */
  heist_slug: string | null;
  loot_group: string;
  points: number;
};

export type MapBuilding = { slug: string; name_en: string; name_es: string | null; district: string | null };

/** Lo que el mapa necesita de cada robo (= edificio). */
export type MapPlace = MapBuilding & {
  loot_min: number | null;
  loot_max: number | null;
  time_seconds: number | null;
  gear: string[];
  description_en: string | null;
  description_es: string | null;
};

/** Lo que el mapa necesita de cada objeto (para las tarjetas del panel). */
export type MapItem = Pick<Item, "slug" | "game_id" | "category" | "name_en" | "name_es" | "rarity" | "image_url" | "fence_max">;

export const lootGroupName = (g: Pick<LootGroup, "name_en" | "name_es">, locale: string) =>
  locale === "es" ? g.name_es : g.name_en;

export const buildingName = (b: Pick<MapBuilding, "name_en" | "name_es">, locale: string) =>
  (locale === "es" && b.name_es) || b.name_en;

/** ¿Encaja el objeto con este tipo de botín? (por categoría o por prefijo de su id del juego) */
export function itemInGroup(item: Pick<Item, "game_id" | "category">, group: LootGroup) {
  if (group.item_category) return item.category === group.item_category;
  return group.item_prefixes.some((p) => item.game_id === p || item.game_id.startsWith(`${p}_`));
}

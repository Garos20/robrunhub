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

/** Distritos en el esquema: posición en el tablero (en %), color y tamaño de la rejilla de edificios. */
export const DISTRICTS = [
  { key: "Loraine Hills", x: 2, y: 3, w: 40, h: 40, cols: 3, tone: "oklch(0.55 0.09 150)" },
  { key: "Palmside", x: 46, y: 3, w: 52, h: 34, cols: 2, tone: "oklch(0.6 0.1 200)" },
  { key: "Sunny Beach", x: 2, y: 48, w: 52, h: 49, cols: 4, tone: "oklch(0.75 0.12 85)" },
  { key: "Downtown", x: 58, y: 41, w: 40, h: 56, cols: 4, tone: "oklch(0.62 0.15 30)" },
] as const;

export const lootGroupName = (g: Pick<LootGroup, "name_en" | "name_es">, locale: string) =>
  locale === "es" ? g.name_es : g.name_en;

export const buildingName = (b: Pick<MapBuilding, "name_en" | "name_es">, locale: string) =>
  (locale === "es" && b.name_es) || b.name_en;

/** ¿Encaja el objeto con este tipo de botín? (por categoría o por prefijo de su id del juego) */
export function itemInGroup(item: Pick<Item, "game_id" | "category">, group: LootGroup) {
  if (group.item_category) return item.category === group.item_category;
  return group.item_prefixes.some((p) => item.game_id === p || item.game_id.startsWith(`${p}_`));
}

// Catálogo de objetos (ver supabase/migrations/*_items.sql).

export const ITEM_CATEGORIES = [
  "weapons",
  "ammo",
  "grenades",
  "weapon_care",
  "armor",
  "medical",
  "keys",
  "break_in",
  "tools",
  "security",
  "valuables",
  "cargo",
  "lab",
  "workbenches",
  "vehicles",
  "car_upgrades",
  "buildings",
  "property",
  "documents",
  "tattoos",
  "junk",
] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const RARITIES = ["common", "uncommon", "epic", "legendary", "exotic"] as const;
export type Rarity = (typeof RARITIES)[number];

export type Item = {
  id: string;
  game_id: string;
  slug: string;
  name_en: string;
  name_es: string | null;
  category: ItemCategory;
  rarity: Rarity | null;
  fence_min: number | null;
  fence_max: number | null;
  image_url: string | null;
  source_url: string | null;
  weapon_id: string | null;
  weapon_mark: number | null;
  /** Nivel cuando varios objetos se llaman igual (1, 2, 3…). */
  level: number | null;
  description_en: string | null;
  description_es: string | null;
};

export type ItemWithWeapon = Item & { weapon: { slug: string; name_en: string } | null };

export const itemName = (item: Pick<Item, "name_en" | "name_es">, locale: string) =>
  (locale === "es" && item.name_es) || item.name_en;

/** Objetos que se usan como equipo en los robos (id del juego → equipo del robo). */
export const ITEM_GEAR: Record<string, string> = {
  safe_key_1: "safe_key",
  room_key_1: "room_key",
  vip_key_1: "keycard",
  idcard_key_1: "id_card",
  drill_1: "drill",
  mini_drill_1: "mini_drill",
  glass_cutter_1: "glass_cutter",
  auto_flipper_1: "jammer",
};

/** Robo donde se usa un objeto. */
export type HeistUse = { slug: string; name_en: string; name_es: string | null; district: string | null };

/** Para cada id de objeto, los robos donde se usa. */
export type ItemUses = Record<string, HeistUse[]>;

/** Escalón de la escalera de autoridad de la prisión (años de condena, #). */
export type AuthorityStep = {
  years: number;
  tattoo_id: string | null;
  mask_name_en: string | null;
  mask_name_es: string | null;
  mask_rarity: Rarity | null;
  mask_image: string | null;
  unlocks: { id: string; name_en: string; name_es: string; item: boolean }[];
};

export const itemDescription = (item: Pick<Item, "description_en" | "description_es">, locale: string) =>
  (locale === "es" && item.description_es) || item.description_en;

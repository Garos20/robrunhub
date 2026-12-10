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
  "misc",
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
};

export type ItemWithWeapon = Item & { weapon: { slug: string; name_en: string } | null };

export const itemName = (item: Pick<Item, "name_en" | "name_es">, locale: string) =>
  (locale === "es" && item.name_es) || item.name_en;

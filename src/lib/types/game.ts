// Tipos de los datos del juego. Reflejan supabase/migrations/*_game_data.sql.

export const WEAPON_CATEGORIES = [
  "pistol",
  "smg",
  "rifle",
  "shotgun",
  "sniper",
  "heavy",
  "melee",
  "throwable",
  "other",
] as const;
export type WeaponCategory = (typeof WEAPON_CATEGORIES)[number];

export const RISK_LEVELS = ["low", "medium", "high", "extreme"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const DATA_STATUSES = ["pendiente", "verificado"] as const;
export type DataStatus = (typeof DATA_STATUSES)[number];

// Stats numéricas de un arma que se pueden comparar y ordenar.
export const WEAPON_STATS = [
  "damage",
  "fire_rate",
  "magazine_size",
  "reload_time",
  "range",
  "price",
] as const;
export type WeaponStat = (typeof WEAPON_STATS)[number];

// Para cada stat: ¿un valor más alto es mejor? (reload_time y price: más bajo es mejor)
export const HIGHER_IS_BETTER: Record<WeaponStat, boolean> = {
  damage: true,
  fire_rate: true,
  magazine_size: true,
  reload_time: false,
  range: true,
  price: false,
};

export type Weapon = {
  id: string;
  slug: string;
  name_en: string;
  name_es: string | null;
  category: WeaponCategory | null;
  damage: number | null;
  fire_rate: number | null;
  magazine_size: number | null;
  reload_time: number | null;
  range: number | null;
  price: number | null;
  description_en: string | null;
  description_es: string | null;
  image_url: string | null;
  source_url: string | null;
  status: DataStatus;
  created_at: string;
  updated_at: string;
};

export type Heist = {
  id: string;
  slug: string;
  name_en: string;
  name_es: string | null;
  loot_min: number | null;
  loot_max: number | null;
  risk: RiskLevel | null;
  players_min: number | null;
  players_max: number | null;
  players_recommended: number | null;
  duration_minutes: number | null;
  description_en: string | null;
  description_es: string | null;
  image_url: string | null;
  source_url: string | null;
  status: DataStatus;
  created_at: string;
  updated_at: string;
};

/** Nombre y descripción en el idioma de la página, con el inglés como respaldo. */
export function localized<T extends { name_en: string; name_es: string | null; description_en: string | null; description_es: string | null }>(
  item: T,
  locale: string,
) {
  const es = locale === "es";
  return {
    name: (es && item.name_es) || item.name_en,
    description: (es ? item.description_es : item.description_en) ?? item.description_en ?? item.description_es,
  };
}

/** Resultado de una consulta: los fallos se devuelven, no se lanzan (se pueden cachear). */
export type Result<T> = { ok: true; data: T } | { ok: false };

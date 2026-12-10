// Tipos de los datos del juego. Reflejan supabase/migrations/*_game_data*.sql.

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

export const DATA_STATUSES = ["pendiente", "verificado"] as const;
export type DataStatus = (typeof DATA_STATUSES)[number];

export type WeaponMark = {
  mark: 1 | 2 | 3;
  damage: number | null;
  headshot_damage: number | null;
  rpm: number | null;
  magazine: number | null;
  range_m: number | null;
  research_cost: number | null;
  district_tier: number | null;
  image_url: string | null;
};

export type Weapon = {
  id: string;
  slug: string;
  name_en: string;
  name_es: string | null;
  category: WeaponCategory | null;
  pellets: number;
  buy_price: number | null;
  buy_price_confirmed: boolean;
  loot_only: boolean;
  beginner_pick: boolean;
  description_en: string | null;
  description_es: string | null;
  image_url: string | null;
  source_url: string | null;
  status: DataStatus;
  created_at: string;
  updated_at: string;
  weapon_marks: WeaponMark[];
};

// Estadísticas que se comparan y ordenan (por versión Mk).
export const MARK_STATS = ["dps", "damage", "headshot_damage", "rpm", "magazine", "range_m", "research_cost"] as const;
export type MarkStat = (typeof MARK_STATS)[number];

// ¿Un valor más alto es mejor? (investigar más barato es mejor)
export const HIGHER_IS_BETTER: Record<MarkStat, boolean> = {
  dps: true,
  damage: true,
  headshot_damage: true,
  rpm: true,
  magazine: true,
  range_m: true,
  research_cost: false,
};

/** Daño por segundo teórico: daño × perdigones × disparos por segundo (sin recargas). */
export function dps(weapon: Pick<Weapon, "pellets">, mark: WeaponMark) {
  if (mark.damage === null || mark.rpm === null) return null;
  return Math.round((mark.damage * weapon.pellets * mark.rpm) / 60);
}

export function markStat(weapon: Weapon, mark: WeaponMark, stat: MarkStat): number | null {
  return stat === "dps" ? dps(weapon, mark) : mark[stat];
}

/** Valor para comparar y ordenar: en escopetas el daño cuenta por disparo (daño × perdigones). */
export function comparableStat(weapon: Weapon, mark: WeaponMark, stat: MarkStat): number | null {
  const value = markStat(weapon, mark, stat);
  if (value === null) return null;
  return stat === "damage" || stat === "headshot_damage" ? value * weapon.pellets : value;
}

/** Máximo de cada estadística entre todas las armas y versiones (escala de las barras). */
export function statMaxima(weapons: Weapon[]) {
  const out = Object.fromEntries(MARK_STATS.map((s) => [s, 0])) as Record<MarkStat, number>;
  for (const w of weapons) {
    for (const m of w.weapon_marks) {
      for (const s of MARK_STATS) out[s] = Math.max(out[s], comparableStat(w, m, s) ?? 0);
    }
  }
  return out;
}

/** Versiones ordenadas (Mk1 → Mk3). */
export function sortedMarks(weapon: Weapon) {
  return [...weapon.weapon_marks].sort((a, b) => a.mark - b.mark);
}

/** La primera versión disponible (la que se muestra por defecto). */
export function baseMark(weapon: Weapon) {
  return sortedMarks(weapon)[0] ?? null;
}

export const GEAR = [
  "id_card",
  "drill",
  "mini_drill",
  "keycard",
  "room_key",
  "safe_key",
  "glass_cutter",
  "jammer",
] as const;
export type Gear = (typeof GEAR)[number];

// Nivel de un robo según el equipo: sin herramientas → mini taladro → taladro.
export const HEIST_TIERS = ["none", "mini_drill", "drill"] as const;
export type HeistTier = (typeof HEIST_TIERS)[number];

export type Heist = {
  id: string;
  slug: string;
  name_en: string;
  name_es: string | null;
  district: string | null;
  loot_min: number | null;
  loot_max: number | null;
  time_seconds: number | null;
  gear: Gear[];
  notes_en: string | null;
  notes_es: string | null;
  description_en: string | null;
  description_es: string | null;
  image_url: string | null;
  source_url: string | null;
  status: DataStatus;
  created_at: string;
  updated_at: string;
};

export function heistTier(heist: Pick<Heist, "gear">): HeistTier {
  if (heist.gear.includes("drill")) return "drill";
  if (heist.gear.includes("mini_drill") || heist.gear.includes("glass_cutter")) return "mini_drill";
  return "none";
}

/** Nombre y descripción en el idioma de la página, con el inglés como respaldo. */
export function localized<
  T extends { name_en: string; name_es: string | null; description_en: string | null; description_es: string | null },
>(item: T, locale: string) {
  const es = locale === "es";
  return {
    name: (es && item.name_es) || item.name_en,
    description: (es ? item.description_es : item.description_en) ?? item.description_en ?? item.description_es,
  };
}

/** Resultado de una consulta: los fallos se devuelven, no se lanzan (se pueden cachear). */
export type Result<T> = { ok: true; data: T } | { ok: false };

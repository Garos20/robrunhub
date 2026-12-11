// Guía «cómo sacar el máximo» de un robo: agrupa los puntos del edificio por tipo y dice qué sale y qué hace falta.
// Todo sale de los datos del mapa (map_points y map_pois.keys); no se añade nada que no esté ahí.
import type { MapPoi, MapPoint, PoiKey } from "@/lib/types/map";

export type GuideDrop = { item: string | null; name_en: string; name_es: string | null; min: number; max: number };

export type GuideGroup = {
  /** Clave estable: clase + nombre en inglés. */
  key: string;
  cls: string;
  name_en: string;
  name_es: string;
  count: number;
  /** Lo que sale en estos puntos. Vacío si es botín aleatorio (entonces vale todo el botín del sitio). */
  drops: GuideDrop[];
  random: boolean;
  steps: { min: number; max: number } | null;
  /** Llaves o herramientas que hacen falta (de map_pois.keys). Vacío = nada. */
  keys: PoiKey[];
  miniDrills: number;
  usb: number;
  /** Llaves de puertas detrás de las que también sale este botín: puede que algunos de estos puntos estén ahí. */
  maybeBehind: PoiKey[];
};

// Orden en la guía: primero lo que se abre con herramientas, luego lo que solo se registra.
const ORDER = [
  "AccessEntityView",
  "safe",
  "deposit",
  "LootObjectView",
  "LootNodeView",
  "CashLootNodeView",
  "RandomLootView",
  "ContainerEntityView",
  "CumulativeChargerView",
  "CashWithdrawalEntityView",
  "LocationEventCargoContainerView",
];

const containerKind = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes("deposit")) return "deposit";
  if (n.includes("safe")) return "safe";
  return "furniture";
};

export function heistGuide(points: MapPoint[], poi: MapPoi | undefined): GuideGroup[] {
  const keys = poi?.keys ?? [];
  const groups = new Map<string, GuideGroup>();
  for (const p of points) {
    const key = `${p.cls}|${p.name_en}`;
    const g =
      groups.get(key) ??
      ({ key, cls: p.cls, name_en: p.name_en, name_es: p.name_es, count: 0, drops: [], random: p.cls === "RandomLootView", steps: null, keys: [], miniDrills: 0, usb: 0, maybeBehind: [] } satisfies GuideGroup);
    g.count++;
    for (const l of p.loot) {
      const id = l.item ?? l.name_en;
      const d = g.drops.find((x) => (x.item ?? x.name_en) === id);
      if (d) {
        d.min = Math.min(d.min, l.min);
        d.max = Math.max(d.max, l.max);
      } else g.drops.push({ item: l.item, name_en: l.name_en, name_es: l.name_es, min: l.min, max: l.max });
      if (l.steps_min !== null && l.steps_max !== null) {
        g.steps = g.steps
          ? { min: Math.min(g.steps.min, l.steps_min), max: Math.max(g.steps.max, l.steps_max) }
          : { min: l.steps_min, max: l.steps_max };
      }
    }
    groups.set(key, g);
  }

  // Qué abre cada llave, según lo que la wiki cuenta detrás de cada puerta
  for (const g of groups.values()) {
    let need: PoiKey[] = [];
    if (g.cls === "AccessEntityView") need = keys.filter((k) => k.opens !== "safe");
    else if (g.cls === "ContainerEntityView") {
      const kind = containerKind(g.name_en);
      if (kind === "safe") need = keys.filter((k) => k.opens === "safe" || k.safes > 0);
      else if (kind === "deposit") need = keys.filter((k) => k.boxes > 0);
      else need = keys.filter((k) => k.cabinets > 0);
      if (kind === "safe") g.miniDrills = need.reduce((s, k) => s + k.mini_drills, 0);
    } else if (g.cls === "CumulativeChargerView") {
      need = keys.filter((k) => k.computers > 0);
      g.usb = need.reduce((s, k) => s + k.usb, 0);
    }
    g.keys = need;
    if (g.cls !== "AccessEntityView" && g.cls !== "ContainerEntityView" && g.drops.length > 0) {
      g.maybeBehind = keys.filter((k) => k.opens !== "safe" && g.drops.some((d) => d.item && k.inside.includes(d.item)));
    }
  }

  const rank = (g: GuideGroup) => {
    const k = g.cls === "ContainerEntityView" ? containerKind(g.name_en) : g.cls;
    const i = ORDER.indexOf(k === "furniture" ? "ContainerEntityView" : k);
    return i < 0 ? ORDER.length : i;
  };
  return [...groups.values()].sort((a, b) => rank(a) - rank(b) || b.count - a.count);
}

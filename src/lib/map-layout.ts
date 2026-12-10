// Tipos de lugares y de puntos del mapa con su color, y los filtros de encima del mapa.
// Los textos viven en messages/*.json (Map.filters.*, Map.kinds.*, Map.classes.*).

export type MapLayer = {
  key: string;
  /** Lugares de interés (map_pois.kind) o puntos de botín (map_points.cls) que entran en la capa. */
  kinds?: string[];
  classes?: string[];
  color: string;
};

export const LAYERS: MapLayer[] = [
  // Edificios
  { key: "bigHeists", kinds: ["heist_bank", "heist_gallery", "heist_hotel", "police_station"], color: "oklch(0.66 0.16 75)" },
  {
    key: "shops",
    kinds: ["shop_jeweler", "shop_gun", "shop_armor", "shop_electronics", "shop_pharmacy", "shop_liquor", "shop_cafe", "shop_gas", "strip_club"],
    color: "oklch(0.66 0.14 55)",
  },
  { key: "homes", kinds: ["house", "hotel"], color: "oklch(0.66 0.12 140)" },
  // Venta
  { key: "fences", kinds: ["fence"], color: "oklch(0.66 0.17 145)" },
  { key: "smugglers", kinds: ["smuggler"], color: "oklch(0.66 0.15 170)" },
  // Servicios
  { key: "hospital", kinds: ["hospital"], color: "oklch(0.66 0.17 25)" },
  { key: "exits", kinds: ["exit"], color: "oklch(0.66 0.02 250)" },
  { key: "parking", kinds: ["car_terminal"], color: "oklch(0.66 0.08 250)" },
  { key: "atms", classes: ["CashWithdrawalEntityView"], color: "oklch(0.66 0.09 220)" },
  // Botín
  { key: "searchNodes", classes: ["LootNodeView"], color: "oklch(0.66 0.15 90)" },
  { key: "randomLoot", classes: ["RandomLootView"], color: "oklch(0.66 0.15 165)" },
  { key: "breakIn", classes: ["LootObjectView"], color: "oklch(0.68 0.2 10)" },
  { key: "containers", classes: ["ContainerEntityView"], color: "oklch(0.65 0.12 230)" },
  { key: "cashPiles", classes: ["CashLootNodeView"], color: "oklch(0.66 0.2 125)" },
  { key: "chargers", classes: ["CumulativeChargerView"], color: "oklch(0.65 0.2 300)" },
  { key: "cargoEvents", classes: ["LocationEventCargoContainerView"], color: "oklch(0.66 0.14 55)" },
  // Seguridad
  { key: "fuseBoxes", kinds: ["fuse_box"], color: "oklch(0.66 0.15 30)" },
  { key: "doors", classes: ["AccessEntityView"], color: "oklch(0.66 0.13 85)" },
];

export const layerOfKind = new Map(LAYERS.flatMap((l) => (l.kinds ?? []).map((k) => [k, l] as const)));
export const layerOfClass = new Map(LAYERS.flatMap((l) => (l.classes ?? []).map((c) => [c, l] as const)));

/**
 * Filtros sencillos que se ven encima del mapa. El botín de dentro de cada edificio no tiene filtro:
 * aparece al tocar el edificio o al acercarse.
 */
export type MapFilter = { key: string; kinds?: string[]; classes?: string[]; icon?: string; tone: string; on: boolean };

export const FILTERS: MapFilter[] = [
  { key: "heists", kinds: ["heist_bank", "heist_gallery", "heist_hotel", "police_station"], icon: "heist_bank", tone: "oklch(0.52 0.17 35)", on: true },
  {
    key: "shops",
    kinds: ["shop_jeweler", "shop_gun", "shop_armor", "shop_electronics", "shop_pharmacy", "shop_liquor", "shop_cafe", "shop_gas", "strip_club"],
    icon: "shop_liquor",
    tone: "oklch(0.3 0.01 250)",
    on: true,
  },
  { key: "homes", kinds: ["house", "hotel"], icon: "house", tone: "oklch(0.42 0.08 155)", on: true },
  { key: "sell", kinds: ["fence", "smuggler"], icon: "fence", tone: "oklch(0.55 0.17 145)", on: true },
  { key: "services", kinds: ["hospital", "exit"], icon: "hospital", tone: "oklch(0.55 0.2 25)", on: true },
  { key: "parking", kinds: ["car_terminal"], icon: "car_terminal", tone: "oklch(0.45 0.12 255)", on: false },
  { key: "atms", classes: ["CashWithdrawalEntityView"], tone: "oklch(0.45 0.12 255)", on: false },
];

export const filterOfKind = new Map(FILTERS.flatMap((f) => (f.kinds ?? []).map((k) => [k, f] as const)));
export const filterOfClass = new Map(FILTERS.flatMap((f) => (f.classes ?? []).map((c) => [c, f] as const)));
export type DistrictKey = "Loraine Hills" | "Sunny Beach" | "Palmside" | "Downtown";

export const DISTRICT_STYLE: Record<DistrictKey, { tone: string; msg: string }> = {
  "Loraine Hills": { tone: "oklch(0.66 0.12 150)", msg: "loraineHills" },
  "Sunny Beach": { tone: "oklch(0.66 0.13 85)", msg: "sunnyBeach" },
  Palmside: { tone: "oklch(0.66 0.11 200)", msg: "palmside" },
  Downtown: { tone: "oklch(0.66 0.15 35)", msg: "downtown" },
};

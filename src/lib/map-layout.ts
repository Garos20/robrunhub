// Capas del mapa interactivo: qué se dibuja, con qué color y en qué apartado del panel.
// Los textos viven en messages/*.json (Map.layers.* y Map.sections.*).

export type LayerSection = "places" | "sell" | "services" | "loot" | "security";

export type MapLayer = {
  key: string;
  section: LayerSection;
  /** Lugares de interés (map_pois.kind) o puntos de botín (map_points.cls) que entran en la capa. */
  kinds?: string[];
  classes?: string[];
  color: string;
  on: boolean;
};

export const SECTIONS: LayerSection[] = ["places", "sell", "services", "loot", "security"];

export const LAYERS: MapLayer[] = [
  // Edificios
  { key: "bigHeists", section: "places", kinds: ["heist_bank", "heist_gallery", "heist_hotel", "police_station"], color: "oklch(0.8 0.16 75)", on: true },
  {
    key: "shops",
    section: "places",
    kinds: ["shop_jeweler", "shop_gun", "shop_armor", "shop_electronics", "shop_pharmacy", "shop_liquor", "shop_cafe", "shop_gas", "strip_club"],
    color: "oklch(0.78 0.14 55)",
    on: true,
  },
  { key: "homes", section: "places", kinds: ["house", "hotel"], color: "oklch(0.78 0.12 140)", on: true },
  // Venta
  { key: "fences", section: "sell", kinds: ["fence"], color: "oklch(0.8 0.17 145)", on: true },
  { key: "smugglers", section: "sell", kinds: ["smuggler"], color: "oklch(0.8 0.15 170)", on: true },
  // Servicios
  { key: "hospital", section: "services", kinds: ["hospital"], color: "oklch(0.72 0.17 25)", on: true },
  { key: "exits", section: "services", kinds: ["exit"], color: "oklch(0.85 0.02 250)", on: true },
  { key: "parking", section: "services", kinds: ["car_terminal"], color: "oklch(0.75 0.08 250)", on: false },
  { key: "atms", section: "services", classes: ["CashWithdrawalEntityView"], color: "oklch(0.8 0.09 220)", on: false },
  // Botín
  { key: "searchNodes", section: "loot", classes: ["LootNodeView"], color: "oklch(0.86 0.15 90)", on: true },
  { key: "randomLoot", section: "loot", classes: ["RandomLootView"], color: "oklch(0.78 0.15 165)", on: true },
  { key: "breakIn", section: "loot", classes: ["LootObjectView"], color: "oklch(0.68 0.2 10)", on: true },
  { key: "containers", section: "loot", classes: ["ContainerEntityView"], color: "oklch(0.65 0.12 230)", on: true },
  { key: "cashPiles", section: "loot", classes: ["CashLootNodeView"], color: "oklch(0.9 0.2 125)", on: true },
  { key: "chargers", section: "loot", classes: ["CumulativeChargerView"], color: "oklch(0.65 0.2 300)", on: true },
  { key: "cargoEvents", section: "loot", classes: ["LocationEventCargoContainerView"], color: "oklch(0.75 0.14 55)", on: false },
  // Seguridad
  { key: "fuseBoxes", section: "security", kinds: ["fuse_box"], color: "oklch(0.75 0.15 30)", on: false },
  { key: "doors", section: "security", classes: ["AccessEntityView"], color: "oklch(0.82 0.13 85)", on: false },
];

export const layerOfKind = new Map(LAYERS.flatMap((l) => (l.kinds ?? []).map((k) => [k, l] as const)));
export const layerOfClass = new Map(LAYERS.flatMap((l) => (l.classes ?? []).map((c) => [c, l] as const)));

export type DistrictKey = "Loraine Hills" | "Sunny Beach" | "Palmside" | "Downtown";

export const DISTRICT_STYLE: Record<DistrictKey, { tone: string; msg: string }> = {
  "Loraine Hills": { tone: "oklch(0.72 0.12 150)", msg: "loraineHills" },
  "Sunny Beach": { tone: "oklch(0.82 0.13 85)", msg: "sunnyBeach" },
  Palmside: { tone: "oklch(0.75 0.11 200)", msg: "palmside" },
  Downtown: { tone: "oklch(0.72 0.15 35)", msg: "downtown" },
};

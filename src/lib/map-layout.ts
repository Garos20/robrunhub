// Dibujo propio de Looty Bay para la página Mapa (unidades del viewBox 1000 × 650).
// Es un esquema hecho a mano: los distritos están en su zona real a grandes rasgos y los
// edificios en una posición aproximada. No se copia ni se calca ningún otro mapa.

export const MAP_W = 1000;
export const MAP_H = 650;

/** Tipo de edificio: decide el icono y la etiqueta (Map.types.*). */
export type PlaceType =
  | "bank"
  | "gasStation"
  | "pharmacy"
  | "cafe"
  | "equipment"
  | "electronics"
  | "convenience"
  | "gunShop"
  | "jewelry"
  | "cottage"
  | "mansion"
  | "gallery"
  | "police"
  | "hotel"
  | "club";

export type DistrictKey = "Loraine Hills" | "Sunny Beach" | "Palmside" | "Downtown";

export const DISTRICT_STYLE: Record<DistrictKey, { tone: string; label: { x: number; y: number }; msg: string }> = {
  "Loraine Hills": { tone: "oklch(0.72 0.12 150)", label: { x: 245, y: 40 }, msg: "loraineHills" },
  "Sunny Beach": { tone: "oklch(0.82 0.13 85)", label: { x: 115, y: 638 }, msg: "sunnyBeach" },
  Palmside: { tone: "oklch(0.75 0.11 200)", label: { x: 530, y: 330 }, msg: "palmside" },
  Downtown: { tone: "oklch(0.72 0.15 35)", label: { x: 810, y: 135 }, msg: "downtown" },
};

/** Posición (aproximada) y tipo de cada edificio, por el slug de su robo. */
export const PLACES: Record<string, { x: number; y: number; type: PlaceType }> = {
  // Loraine Hills: casas al norte de la isla oeste
  "cottage-no-3": { x: 165, y: 120, type: "cottage" },
  "cottage-no-4": { x: 240, y: 100, type: "cottage" },
  "cottage-no-5": { x: 315, y: 125, type: "cottage" },
  "elite-cottage": { x: 190, y: 190, type: "cottage" },
  "nobles-mansion": { x: 300, y: 300, type: "mansion" },
  // Sunny Beach: comercios y hoteles al sur de la isla oeste
  "jewelry-store-west": { x: 160, y: 420, type: "jewelry" },
  "gun-shop-west": { x: 210, y: 420, type: "gunShop" },
  "pharmacy-sunny-beach": { x: 285, y: 420, type: "pharmacy" },
  "electronics-store-sunny-beach": { x: 335, y: 420, type: "electronics" },
  "equipment-store-west": { x: 160, y: 485, type: "equipment" },
  "convenience-store-sunny-beach": { x: 210, y: 485, type: "convenience" },
  "strip-club": { x: 285, y: 485, type: "club" },
  "reef-hotel": { x: 335, y: 485, type: "hotel" },
  "seasons-hotel": { x: 160, y: 572, type: "hotel" },
  "grand-hotel": { x: 310, y: 572, type: "hotel" },
  "ocean-breeze-cafe": { x: 235, y: 622, type: "cafe" },
  // Palm Side: la isla del centro
  "art-gallery": { x: 565, y: 405, type: "gallery" },
  "police-station": { x: 480, y: 500, type: "police" },
  // Downtown: la isla este, en cuadrícula
  "looty-bay-bank": { x: 750, y: 260, type: "bank" },
  "gas-station": { x: 895, y: 285, type: "gasStation" },
  "electronics-store-downtown": { x: 725, y: 375, type: "electronics" },
  "pharmacy-downtown": { x: 775, y: 375, type: "pharmacy" },
  "convenience-store-downtown-north": { x: 845, y: 230, type: "convenience" },
  "convenience-store-downtown-center": { x: 845, y: 375, type: "convenience" },
  "jewelry-store-east": { x: 895, y: 375, type: "jewelry" },
  "rusty-burgers-cafe": { x: 725, y: 485, type: "cafe" },
  "gun-shop-east": { x: 785, y: 485, type: "gunShop" },
  "equipment-store-east": { x: 870, y: 485, type: "equipment" },
};

export const ISLANDS = {
  west: "M120 60C200 20 330 30 390 80C430 120 420 200 405 260C390 310 425 360 418 420C410 500 420 560 380 592C320 625 150 625 90 592C50 560 55 480 70 420C85 360 50 300 60 230C70 160 60 100 120 60Z",
  westPier: "M218 588H252V640H218Z",
  center: "M460 360C500 330 580 335 602 370C625 410 616 520 600 570C585 610 480 615 455 580C430 540 430 400 460 360Z",
  east: "M680 170C760 130 900 140 950 190C985 240 975 450 965 540C955 600 880 620 760 615C680 610 650 570 650 500C650 400 640 220 680 170Z",
};

/** Calles (trazos). La autopista cruza las tres islas; el puente norte une la oeste con Downtown. */
export const ROADS = {
  highways: ["M0 540H1000", "M400 250H690"],
  streets: [
    // Isla oeste
    "M120 240V90Q120 70 140 70H350Q370 70 370 90V240",
    "M95 240H400",
    "M120 240V540",
    "M370 240V540",
    "M245 240V540",
    "M120 360H370",
    "M120 450H370",
    "M235 540V615",
    "M245 70V240",
    // Palm Side
    "M520 360V540",
    "M462 450H605",
    // Downtown
    "M690 200H930Q950 200 950 220V540",
    "M690 200V590",
    "M810 200V590",
    "M930 320V540",
    "M690 320H950",
    "M690 430H950",
  ],
};

/** Manzanas de relleno (x, y, ancho, alto) para que el dibujo parezca una ciudad. */
export const BLOCKS: [number, number, number, number][] = [
  // Loraine Hills
  [135, 85, 45, 30], [195, 85, 40, 28], [260, 82, 45, 30], [300, 150, 55, 40], [140, 150, 40, 30],
  [140, 205, 90, 25], [265, 180, 40, 40], [140, 260, 90, 80], [265, 258, 90, 80],
  // Sunny Beach
  [135, 375, 95, 60], [260, 375, 95, 60], [135, 462, 95, 65], [260, 462, 95, 65],
  [130, 555, 70, 30], [275, 552, 80, 30],
  // Palm Side
  [470, 372, 40, 65], [532, 370, 60, 70], [470, 462, 40, 65], [532, 462, 55, 65],
  // Downtown
  [702, 212, 96, 96], [822, 212, 96, 96], [702, 332, 96, 86], [822, 332, 96, 86],
  [702, 442, 96, 86], [822, 442, 96, 86], [702, 552, 96, 30], [822, 552, 110, 35],
];

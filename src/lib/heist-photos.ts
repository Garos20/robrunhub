// Fotos de los robos: capturas y fotogramas del material oficial del juego (Steam, de Kefir), siempre con su crédito.
// Cada marcador señala en la foto un tipo de punto del robo (por su nombre en inglés en map_points.name_en);
// la posición va en % de la imagen y se coloca a mano mirando la foto.

export type PhotoFile = { src: string; width: number; height: number };

export type HeistPhoto = {
  /** Vista general del sitio. */
  main: PhotoFile & { markers: { x: number; y: number; point: string }[] };
  /** Fotos de cerca de lo que se abre (puertas, cajas fuertes…), por nombre en inglés del punto. */
  closeups: Record<string, PhotoFile>;
  /** De dónde salen las fotos (texto en Heists.detail.photoCredit.*). */
  credit: "steam" | "trailer";
  /** Qué local sale, si la foto no es seguro de esta sucursal (texto en Heists.detail.photoPlace.*). */
  place?: "jewelry" | "shop";
};

const HD = { width: 1600, height: 900 };

const JEWELRY: HeistPhoto = {
  main: {
    src: "/heists/jewelry-store.webp",
    width: 1600,
    height: 901,
    markers: [
      { x: 41.5, y: 33, point: "Jewelry on stands" },
      { x: 96.5, y: 40, point: "Jewelry on stands" },
      { x: 66.2, y: 51, point: "Cash · search node" },
    ],
  },
  closeups: {},
  credit: "steam",
  place: "jewelry",
};

// Tienda del tráiler oficial: no se sabe de cuál de las tres es
const SHOP: HeistPhoto = {
  main: { src: "/heists/shop.webp", ...HD, markers: [] },
  closeups: {},
  credit: "trailer",
  place: "shop",
};

export const HEIST_PHOTOS: Record<string, HeistPhoto> = {
  "looty-bay-bank": {
    main: { src: "/heists/bank-vault-open.webp", ...HD, markers: [{ x: 11, y: 30, point: "Vault door" }] },
    closeups: {
      "Vault door": { src: "/heists/bank-vault-door.webp", ...HD },
      "Deposit box": { src: "/heists/bank-deposit-boxes.webp", ...HD },
    },
    credit: "trailer",
  },
  "strip-club": {
    main: { src: "/heists/strip-club.webp", ...HD, markers: [] },
    closeups: {},
    credit: "trailer",
  },
  "jewelry-store-west": JEWELRY,
  "jewelry-store-east": JEWELRY,
  "convenience-store-sunny-beach": SHOP,
  "convenience-store-downtown-north": SHOP,
  "convenience-store-downtown-center": SHOP,
};

// Vídeo de fondo: tráiler oficial de ROB RUN servido por Steam (HLS, calidad automática).
// Si Steam cambia el tráiler, actualiza la URL con:
// https://store.steampowered.com/api/appdetails?appids=4262460&filters=movies  → movies[].hls_h264
export const TRAILER = {
  hls: "https://video.akamai.steamstatic.com/store_trailers/4262460/1670834948/526423354ca76fe8f929a805ace5aa0da933f385/1775656792/hls_264_master.m3u8",
  /** Tramo de juego en bucle (segundos): sin el logo del principio ni el mapa y el cartel final. */
  loopStart: 1.5,
  loopEnd: 36.5,
  steamUrl: "https://store.steampowered.com/app/4262460/",
} as const;

/** Segundo del tráiler por el que empieza el banner de cada sección (escena que encaja con el tema). */
export const SECTION_CLIP = {
  home: 1.5, // enmascarados con armas
  weapons: 17.5, // tiroteo en la discoteca
  compare: 2, // pistolero enmascarado y pelea en la cárcel
  heists: 8.25, // atraco a la tienda
  items: 28, // hotel con bolsas de dinero
  servers: 23.75, // persecución con la policía
  players: 32.25, // quedada de coches con la banda
} as const;
export type SectionClip = keyof typeof SECTION_CLIP;

// Vídeo de la portada: tráiler oficial de ROB RUN servido por Steam (HLS, calidad automática).
// Si Steam cambia el tráiler, actualiza la URL con:
// https://store.steampowered.com/api/appdetails?appids=4262460&filters=movies  → movies[].hls_h264
export const HERO_TRAILER = {
  hls: "https://video.akamai.steamstatic.com/store_trailers/4262460/1670834948/526423354ca76fe8f929a805ace5aa0da933f385/1775656792/hls_264_master.m3u8",
  /** Tramo en bucle (segundos): sin el logo del principio ni el cartel final. */
  start: 1.5,
  end: 36.5,
  steamUrl: "https://store.steampowered.com/app/4262460/",
} as const;

// Tipos del histórico de jugadores (compartidos entre servidor y cliente).
export const PLAYER_RANGES = ["24h", "7d", "30d"] as const;
export type PlayerRange = (typeof PLAYER_RANGES)[number];

export type PlayerPoint = { t: string; avg: number; max: number };
export type PlayerSeries = Record<PlayerRange, PlayerPoint[]>;

import type { PlayerPoint } from "@/lib/types/players";

/** Curva de jugadores de las últimas 24 h, de fondo en la cabecera (decorativa: la gráfica completa está en Inicio). */
export function PlayersBackdrop({ points }: { points: PlayerPoint[] }) {
  if (points.length < 2) return null;
  const W = 1000;
  const H = 300;
  const max = Math.max(...points.map((p) => p.avg)) * 1.08;
  const xy = points.map((p, i) => [(i / (points.length - 1)) * W, H - (p.avg / max) * H] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 -z-10 h-[70%] w-full opacity-80">
      <defs>
        <linearGradient id="players-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.8 0.15 78)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="oklch(0.8 0.15 78)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line}L${W} ${H}L0 ${H}Z`} fill="url(#players-fill)" />
      <path d={line} fill="none" stroke="oklch(0.8 0.15 78 / 0.6)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

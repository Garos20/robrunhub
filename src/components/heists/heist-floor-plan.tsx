import { ClassIcon } from "@/components/map/loot-style";
import { layerOfClass } from "@/lib/map-layout";
import type { MapPoint } from "@/lib/types/map";

/**
 * Plano propio de un edificio: su contorno y cada punto de botín, puerta o caja fuerte en su sitio.
 * Las posiciones vienen del mapa (ROB RUN Wiki, con permiso); el dibujo es nuestro.
 */
export function HeistFloorPlan({ points, label }: { points: MapPoint[]; label: string }) {
  if (points.length === 0) return null;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const pad = 10;
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  const w = Math.max(...xs) - Math.min(...xs) + pad * 2;
  const h = Math.max(...ys) - Math.min(...ys) + pad * 2;
  // Marco algo mayor que el edificio, con la proporción del panel
  const side = Math.max(w, h * 1.25) * 1.12;
  const vw = side;
  const vh = side / 1.25;
  const vx = x0 + w / 2 - vw / 2;
  const vy = y0 + h / 2 - vh / 2;
  const r = Math.max(2.2, side / 50);
  const grid = side / 12;
  const lines = Array.from({ length: 14 }, (_, i) => i);
  const round = (v: number) => Number(v.toFixed(2));

  return (
    <svg role="img" aria-label={label} viewBox={`${round(vx)} ${round(vy)} ${round(vw)} ${round(vh)}`} className="block h-auto w-full">
      <rect x={vx} y={vy} width={vw} height={vh} fill="oklch(0.17 0.01 70)" />
      <g stroke="oklch(0.9 0.02 80 / 0.05)" strokeWidth={side / 900}>
        {lines.map((i) => (
          <line key={`v${i}`} x1={round(vx + i * grid)} y1={vy} x2={round(vx + i * grid)} y2={vy + vh} />
        ))}
        {lines.map((i) => (
          <line key={`h${i}`} x1={vx} y1={round(vy + i * grid)} x2={vx + vw} y2={round(vy + i * grid)} />
        ))}
      </g>
      <rect
        x={round(x0)}
        y={round(y0)}
        width={round(w)}
        height={round(h)}
        rx={side / 120}
        fill="oklch(0.24 0.008 70)"
        stroke="oklch(0.8 0.15 78 / 0.55)"
        strokeWidth={side / 260}
      />
      {points.map((p) => {
        const color = layerOfClass.get(p.cls)?.color ?? "oklch(0.8 0.02 80)";
        return (
          <g key={p.id} transform={`translate(${round(p.x)} ${round(p.y)})`}>
            <circle r={round(r)} fill="oklch(0.15 0.01 70)" stroke={color} strokeWidth={round(r / 5.5)} />
            <ClassIcon
              cls={p.cls}
              x={round(-r * 0.58)}
              y={round(-r * 0.58)}
              width={round(r * 1.16)}
              height={round(r * 1.16)}
              color={color}
              strokeWidth={2.4}
              aria-hidden
            />
          </g>
        );
      })}
    </svg>
  );
}

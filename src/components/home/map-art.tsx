import { FRAME, HIGHWAY, ISLANDS, ROADS } from "@/lib/map-geometry";

/** Dibujo de Looty Bay en líneas ámbar para la tarjeta del mapa (el mismo plano propio de /map). */
export function MapArt({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox={`${FRAME.x + 200} ${FRAME.y + 500} ${FRAME.w - 300} ${FRAME.h - 900}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <g fill="oklch(0.8 0.15 78 / 0.07)" stroke="oklch(0.8 0.15 78 / 0.55)" strokeWidth={10}>
        {Object.entries(ISLANDS).map(([k, d]) => (
          <path key={k} d={d} />
        ))}
      </g>
      <g fill="none" stroke="oklch(0.8 0.15 78 / 0.22)" strokeWidth={14} strokeLinecap="round">
        {ROADS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <path d={HIGHWAY} stroke="oklch(0.8 0.15 78 / 0.4)" strokeWidth={22} fill="none" />
    </svg>
  );
}

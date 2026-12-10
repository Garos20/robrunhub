"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { LocateFixedIcon, MinusIcon, PlusIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  BLOCKS,
  DISTRICT_STYLE,
  type DistrictKey,
  ISLANDS,
  MAP_H,
  MAP_W,
  PLACES,
  ROADS,
} from "@/lib/map-layout";
import { buildingName, type LootGroup, lootGroupName, type MapItem, type MapLoot, type MapPlace } from "@/lib/types/map";
import { cn } from "@/lib/utils";
import { lootIcon, PLACE_ICONS } from "./loot-style";
import { PlaceList, PlacePanel, type PlaceTally } from "./place-panel";

type View = { k: number; x: number; y: number };
const MAX_K = 4;
const FULL: View = { k: 1, x: 0, y: 0 };

const clampView = ({ k, x, y }: View): View => {
  const kk = Math.min(MAX_K, Math.max(1, k));
  return {
    k: kk,
    x: Math.min(0, Math.max(MAP_W * (1 - kk), x)),
    y: Math.min(0, Math.max(MAP_H * (1 - kk), y)),
  };
};
/** Vista centrada en un punto del mapa con un zoom dado. */
const focusOn = (px: number, py: number, k: number) => clampView({ k, x: MAP_W / 2 - px * k, y: MAP_H / 2 - py * k });

/**
 * Mapa interactivo de Looty Bay: dibujo propio con un icono por edificio.
 * Rueda o pellizco para el zoom, arrastrar para moverse, clic en un edificio para ver su botín.
 */
export function LootyBayMap({
  groups,
  loot,
  places,
  items,
}: {
  groups: LootGroup[];
  loot: MapLoot[];
  places: MapPlace[];
  items: MapItem[];
}) {
  const t = useTranslations("Map");
  const locale = useLocale();
  const initialPlace = useSearchParams().get("place");
  const startPlace = initialPlace && PLACES[initialPlace] ? initialPlace : null;

  const [selected, setSelected] = useState<string | null>(startPlace);
  const [hover, setHover] = useState<string | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [view, setView] = useState<View>(() =>
    startPlace ? focusOn(PLACES[startPlace].x, PLACES[startPlace].y, 2.2) : FULL,
  );
  const [animate, setAnimate] = useState(false);
  const [pxPerUnit, setPxPerUnit] = useState(0.9);

  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);

  // Recuento de puntos de botín por edificio y tipo
  const tallies = useMemo(() => {
    const m = new Map<string, PlaceTally>();
    for (const l of loot) {
      if (!l.heist_slug) continue;
      const cur = m.get(l.heist_slug) ?? { total: 0, byGroup: new Map<string, number>() };
      cur.total += l.points;
      cur.byGroup.set(l.loot_group, (cur.byGroup.get(l.loot_group) ?? 0) + l.points);
      m.set(l.heist_slug, cur);
    }
    return m;
  }, [loot]);
  const shownPlaces = useMemo(() => places.filter((p) => PLACES[p.slug] && tallies.has(p.slug)), [places, tallies]);
  const placeBySlug = useMemo(() => new Map(places.map((p) => [p.slug, p])), [places]);
  const presentGroups = useMemo(
    () => groups.filter((g) => [...tallies.values()].some((tl) => tl.byGroup.has(g.key))),
    [groups, tallies],
  );

  // Tamaño real del dibujo en pantalla, para que los iconos midan siempre lo mismo
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const ro = new ResizeObserver(([e]) => setPxPerUnit(e.contentRect.width / MAP_W || 0.9));
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  const toMap = useCallback((clientX: number, clientY: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * MAP_W, y: ((clientY - r.top) / r.height) * MAP_H };
  }, []);

  const zoomAt = useCallback((px: number, py: number, factor: number) => {
    setView((v) => {
      const k = Math.min(MAX_K, Math.max(1, v.k * factor));
      const r = k / v.k;
      return clampView({ k, x: px - (px - v.x) * r, y: py - (py - v.y) * r });
    });
  }, []);

  // Rueda del ratón: zoom donde está el cursor (sin mover la página)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setAnimate(false);
      const p = toMap(e.clientX, e.clientY);
      zoomAt(p.x, p.y, e.deltaY < 0 ? 1.2 : 1 / 1.2);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [toMap, zoomAt]);

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (pointers.current.size === 0) moved.current = 0;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setAnimate(false);
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const r = svgRef.current!.getBoundingClientRect();
    const scale = MAP_W / r.width;
    if (pointers.current.size === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      moved.current += Math.abs(dx) + Math.abs(dy);
      // Se captura el puntero solo al arrastrar, para no romper el clic en los edificios
      if (moved.current > 6 && !svgRef.current!.hasPointerCapture(e.pointerId)) {
        svgRef.current!.setPointerCapture(e.pointerId);
      }
      if (moved.current > 6) setView((v) => clampView({ ...v, x: v.x + dx * scale, y: v.y + dy * scale }));
    } else if (pointers.current.size === 2) {
      // Pellizco: zoom según cuánto cambia la distancia entre los dos dedos
      const [a, b] = [...pointers.current.entries()].map(([id, p]) =>
        id === e.pointerId ? { x: e.clientX, y: e.clientY } : p,
      );
      const [pa, pb] = [...pointers.current.values()];
      const before = Math.hypot(pa.x - pb.x, pa.y - pb.y);
      const after = Math.hypot(a.x - b.x, a.y - b.y);
      moved.current += 10;
      if (before > 0) {
        const mid = toMap((a.x + b.x) / 2, (a.y + b.y) / 2);
        zoomAt(mid.x, mid.y, after / before);
      }
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
  };

  const zoomButton = (factor: number) => {
    setAnimate(true);
    zoomAt(MAP_W / 2, MAP_H / 2, factor);
  };

  const select = (slug: string | null, zoom = false) => {
    setSelected(slug);
    if (slug && zoom && PLACES[slug]) {
      setAnimate(true);
      setView((v) => focusOn(PLACES[slug].x, PLACES[slug].y, Math.max(v.k, 2)));
    }
  };

  // Escape cierra el panel
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const narrow = pxPerUnit * MAP_W < 640;
  const rPx = narrow ? 11 : 15;
  /** Escala de los iconos: radio 14 en su propio dibujo = rPx píxeles en pantalla. */
  const markerScale = rPx / 14 / (pxPerUnit * view.k);

  // Orden fijo (el elegido, encima): reordenar al pasar el ratón rompería el clic en pantallas táctiles
  const order = [...shownPlaces].sort((a, b) => Number(a.slug === selected) - Number(b.slug === selected));
  const tipPlace = !narrow ? (hover ?? selected) : null;
  const selectedPlace = selected ? placeBySlug.get(selected) : undefined;
  const filterGroup = filter ? groups.find((g) => g.key === filter) : undefined;

  return (
    <div className="flex flex-col gap-4">
      {/* ¿Qué buscas? */}
      <div className="flex flex-col gap-2">
        <p className="hud-label">{t("lootTypes")}</p>
        <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <div role="group" aria-label={t("lootTypes")} className="flex w-max gap-1.5 sm:w-auto sm:flex-wrap">
            {presentGroups.map((g) => {
              const Icon = lootIcon(g.key);
              const active = filter === g.key;
              return (
                <button
                  key={g.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilter(active ? null : g.key);
                    setSelected(null);
                  }}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:border-primary/50 hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {lootGroupName(g, locale)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem] lg:items-start">
        {/* Mapa */}
        <div className="hud-panel relative overflow-hidden p-0 [--panel-bg:oklch(0.17_0.03_240)]">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            role="application"
            aria-label={t("mapLabel")}
            className="block aspect-[1000/650] w-full cursor-grab touch-none select-none active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onClick={(e) => {
              if (e.target === svgRef.current && moved.current < 6) setSelected(null);
            }}
          >
            <defs>
              <pattern id="map-water" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M0 14q7-5 14 0t14 0" fill="none" stroke="oklch(1 0 0 / 0.05)" strokeWidth="1.2" />
              </pattern>
              <clipPath id="map-west">
                <path d={ISLANDS.west} />
              </clipPath>
            </defs>
            <rect width={MAP_W} height={MAP_H} fill="oklch(0.17 0.03 240)" />
            <rect width={MAP_W} height={MAP_H} fill="url(#map-water)" />

            <g
              style={{
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
                transition: animate ? "transform 450ms cubic-bezier(.2,.7,.2,1)" : "none",
              }}
              pointerEvents="none"
            >
              {/* Costa (arena) y tierra */}
              <g fill="oklch(0.5 0.07 80)" stroke="oklch(0.5 0.07 80)" strokeWidth="14" strokeLinejoin="round">
                {Object.values(ISLANDS).map((d) => (
                  <path key={d} d={d} />
                ))}
              </g>
              <g fill="oklch(0.22 0.004 250)">
                {Object.values(ISLANDS).map((d) => (
                  <path key={d} d={d} />
                ))}
              </g>
              {/* Zonas de distrito en la isla oeste: Loraine Hills al norte, Sunny Beach al sur */}
              <g clipPath="url(#map-west)" opacity="0.07">
                <rect x="0" y="0" width="450" height="340" fill={DISTRICT_STYLE["Loraine Hills"].tone} />
                <rect x="0" y="340" width="450" height="310" fill={DISTRICT_STYLE["Sunny Beach"].tone} />
              </g>
              <path d={ISLANDS.center} fill={DISTRICT_STYLE.Palmside.tone} opacity="0.07" />
              <path d={ISLANDS.east} fill={DISTRICT_STYLE.Downtown.tone} opacity="0.07" />

              {/* Manzanas */}
              <g fill="oklch(0.29 0.005 250)">
                {BLOCKS.map(([x, y, w, h]) => (
                  <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="3" />
                ))}
              </g>
              {/* Calles y autopista */}
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {ROADS.highways.map((d) => (
                  <path key={d} d={d} stroke="oklch(0.42 0.004 250)" strokeWidth="16" />
                ))}
                {ROADS.streets.map((d) => (
                  <path key={d} d={d} stroke="oklch(0.37 0.004 250)" strokeWidth="9" />
                ))}
                {ROADS.highways.map((d) => (
                  <path key={`${d}-l`} d={d} stroke="oklch(0.8 0.14 85 / 0.45)" strokeWidth="1.2" strokeDasharray="10 9" />
                ))}
              </g>

              {/* Nombres de los distritos */}
              {(Object.entries(DISTRICT_STYLE) as [DistrictKey, (typeof DISTRICT_STYLE)[DistrictKey]][]).map(([key, d]) => (
                <text
                  key={key}
                  x={d.label.x}
                  y={d.label.y}
                  textAnchor="middle"
                  fill={d.tone}
                  stroke="oklch(0.12 0.02 240)"
                  strokeWidth="5"
                  paintOrder="stroke"
                  className="font-heading text-[19px] font-bold tracking-[0.2em] uppercase"
                  style={{ fontSize: 19 / Math.sqrt(view.k) }}
                >
                  {t(`districts.${d.msg}` as never)}
                </text>
              ))}
            </g>

            {/* Edificios (fuera del grupo con transición para poder hacer clic mientras se mueve) */}
            <g
              style={{
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
                transition: animate ? "transform 450ms cubic-bezier(.2,.7,.2,1)" : "none",
              }}
            >
              {order.map((p) => {
                const pos = PLACES[p.slug];
                const Icon = PLACE_ICONS[pos.type];
                const tally = tallies.get(p.slug)!;
                const count = filter ? (tally.byGroup.get(filter) ?? 0) : tally.total;
                const dim = filter !== null && count === 0;
                const on = selected === p.slug;
                const tone = DISTRICT_STYLE[p.district as DistrictKey]?.tone ?? "var(--primary)";
                const name = buildingName(p, locale);
                return (
                  <g
                    key={p.slug}
                    role="button"
                    tabIndex={0}
                    aria-pressed={on}
                    aria-label={t("placeLabel", { name, points: tally.total })}
                    transform={`translate(${pos.x} ${pos.y}) scale(${markerScale})`}
                    className="cursor-pointer outline-none [&:focus-visible_.ring]:stroke-primary [&:focus-visible_.ring]:stroke-[4]"
                    opacity={dim ? 0.28 : 1}
                    onClick={() => {
                      if (moved.current > 6) return;
                      select(on ? null : p.slug);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        select(on ? null : p.slug, true);
                      }
                    }}
                    onPointerEnter={() => setHover(p.slug)}
                    onPointerLeave={() => setHover((h) => (h === p.slug ? null : h))}
                    onFocus={() => setHover(p.slug)}
                    onBlur={() => setHover((h) => (h === p.slug ? null : h))}
                  >
                    <circle r="22" fill="transparent" />
                    {on && (
                      <circle r="20" fill="none" stroke="var(--primary)" strokeWidth="2" className="animate-ping [transform-box:fill-box] [transform-origin:center]" />
                    )}
                    <circle
                      className="ring"
                      r="14"
                      fill={on ? "var(--primary)" : "oklch(0.14 0.004 250)"}
                      stroke={on || (filter && !dim) ? "var(--primary)" : tone}
                      strokeWidth="2.5"
                    />
                    <Icon
                      x={-8}
                      y={-8}
                      width={16}
                      height={16}
                      strokeWidth={2.2}
                      color={on ? "var(--primary-foreground)" : "oklch(0.93 0 0)"}
                      aria-hidden
                    />
                    {filter && !dim && (
                      <g transform="translate(13 -12)">
                        <rect x="-9" y="-8" width={String(count).length * 7 + 10} height="16" rx="3" fill="var(--primary)" />
                        <text x="-4" y="4" className="font-mono text-[11px] font-bold" fill="var(--primary-foreground)">
                          {count}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
              {tipPlace && PLACES[tipPlace] && placeBySlug.get(tipPlace) && (() => {
                const pos = PLACES[tipPlace];
                const name = buildingName(placeBySlug.get(tipPlace)!, locale);
                const w = Math.max(name.length, 14) * 7.2 + 24;
                return (
                  <g transform={`translate(${pos.x} ${pos.y}) scale(${markerScale})`} pointerEvents="none">
                    <g transform={`translate(${-w / 2} ${pos.y * view.k + view.y < 90 ? 22 : -58})`}>
                      <rect width={w} height="36" rx="3" fill="oklch(0.1 0 0 / 0.94)" stroke="var(--primary)" strokeWidth="1" />
                      <text x="12" y="15" className="font-heading text-[13px] font-bold" fill="oklch(0.97 0 0)">
                        {name}
                      </text>
                      <text x="12" y="29" className="text-[10px]" fill="oklch(0.75 0 0)">
                        {t("points", { count: tallies.get(tipPlace)?.total ?? 0 })}
                      </text>
                    </g>
                  </g>
                );
              })()}
            </g>
          </svg>

          {/* Controles del zoom */}
          <div className="absolute top-3 right-3 flex flex-col border bg-background/85 backdrop-blur">
            {[
              { label: t("zoomIn"), icon: PlusIcon, on: () => zoomButton(1.5) },
              { label: t("zoomOut"), icon: MinusIcon, on: () => zoomButton(1 / 1.5) },
              {
                label: t("reset"),
                icon: LocateFixedIcon,
                on: () => {
                  setAnimate(true);
                  setView(FULL);
                },
              },
            ].map(({ label, icon: Icon, on }) => (
              <button
                key={label}
                type="button"
                onClick={on}
                title={label}
                className="grid size-9 place-items-center border-b text-muted-foreground last:border-b-0 hover:bg-primary hover:text-primary-foreground"
              >
                <Icon className="size-4" aria-hidden />
                <span className="sr-only">{label}</span>
              </button>
            ))}
          </div>
          <p className="pointer-events-none absolute top-2 left-3 hidden max-w-[70%] bg-background/70 sm:block px-1.5 py-0.5 text-[10px] text-foreground/70 sm:text-[11px]">
            {t("schematic")}
          </p>
        </div>

        {/* Panel: el edificio elegido o la lista de lugares */}
        {selectedPlace ? (
          <PlacePanel
            key={selectedPlace.slug}
            place={selectedPlace}
            type={PLACES[selectedPlace.slug].type}
            tally={tallies.get(selectedPlace.slug)!}
            groups={groups}
            items={items}
            onClose={() => setSelected(null)}
          />
        ) : (
          <PlaceList
            places={shownPlaces}
            tallies={tallies}
            filter={filterGroup ?? null}
            onPick={(slug) => select(slug, true)}
          />
        )}
      </div>
    </div>
  );
}

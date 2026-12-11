"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { LocateFixedIcon, MinusIcon, PlusIcon, XIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { DISTRICT_STYLE, type DistrictKey, FILTERS, filterOfClass, filterOfKind, layerOfClass } from "@/lib/map-layout";
import { BUILDINGS, DISTRICT_LABELS, FRAME, HIGHWAY, ISLANDS, LAND, ROADS } from "@/lib/map-geometry";
import { localName, type MapData, type MapHeist, type MapItem, type MapPoint } from "@/lib/types/map";
import { ClassIcon, KindIcon } from "./loot-style";
import { MapPanel } from "./map-panel";
import { MapToolbar } from "./map-toolbar";

export type Selection = { type: "poi" | "point"; id: string } | null;

type View = { k: number; tx: number; ty: number };
type Vec = { x: number; y: number };

const MAX_K = 40;
/** Zoom máximo al encuadrar un edificio (luego se puede acercar más a mano). */
const FIT_K = 16;
const C: Vec = { x: FRAME.x + FRAME.w / 2, y: FRAME.y + FRAME.h / 2 };
const FULL: View = { k: 1, tx: 0, ty: 0 };
/** A partir de este zoom se ve el botín de todos los edificios. */
const DETAIL_K = 3;

/** Colores del dibujo: mapa claro y plano, como un plano de la ciudad. */
const INK = {
  water: "oklch(0.74 0.075 205)",
  waterLine: "oklch(0.8 0.06 205)",
  sand: "oklch(0.9 0.06 88)",
  land: "oklch(0.955 0.012 85)",
  sidewalk: "oklch(0.88 0.006 85)",
  road: "oklch(0.76 0.004 250)",
  highway: "oklch(0.68 0.004 250)",
  building: "oklch(0.86 0.006 250)",
  buildingLine: "oklch(0.74 0.006 250)",
  buildingOn: "oklch(0.93 0.06 85)",
  label: "oklch(0.55 0.01 250 / 0.45)",
  icon: "oklch(0.25 0.01 250)",
};

/** Limita el zoom y el desplazamiento para no perder el mapa de vista. */
const clampView = ({ k, tx, ty }: View): View => {
  const kk = Math.min(MAX_K, Math.max(1, k));
  const slackX = FRAME.w * 0.3, slackY = FRAME.h * 0.3;
  const minX = (FRAME.x + FRAME.w) * (1 - kk) - slackX * (kk - 1);
  const maxX = FRAME.x * (1 - kk) + slackX * (kk - 1);
  const minY = (FRAME.y + FRAME.h) * (1 - kk) - slackY * (kk - 1);
  const maxY = FRAME.y * (1 - kk) + slackY * (kk - 1);
  return { k: kk, tx: Math.min(maxX, Math.max(minX, tx)), ty: Math.min(maxY, Math.max(minY, ty)) };
};

/** Zoom manteniendo fijo el punto u de la pantalla. */
const zoomView = (v: View, u: Vec, factor: number): View => {
  const k = Math.min(MAX_K, Math.max(1, v.k * factor));
  return clampView({ k, tx: u.x - (k * (u.x - v.tx)) / v.k, ty: u.y - (k * (u.y - v.ty)) / v.k });
};

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * Mapa interactivo de Looty Bay: un plano sencillo con los lugares importantes.
 * Al tocar un edificio se acerca y enseña su botín por dentro.
 * Dibujo propio a partir de las posiciones de ROB RUN Wiki (con su permiso).
 */
export function LootyBayMap({ data, items, heists }: { data: MapData; items: MapItem[]; heists: MapHeist[] }) {
  const t = useTranslations("Map");
  const locale = useLocale();
  const params = useSearchParams();

  const poiById = useMemo(() => new Map(data.pois.map((p) => [p.id, p])), [data.pois]);
  const pointById = useMemo(() => new Map(data.points.map((p) => [p.id, p])), [data.points]);
  const poiByHeist = useMemo(
    () => new Map(data.pois.filter((p) => p.heist_slug && p.kind !== "fuse_box").map((p) => [p.heist_slug!, p])),
    [data.pois],
  );
  const itemById = useMemo(() => new Map(items.map((i) => [i.game_id, i])), [items]);
  const heistBySlug = useMemo(() => new Map(heists.map((h) => [h.slug, h])), [heists]);

  // Estado inicial desde la URL: ?place=<robo>, ?poi=<id>, ?point=<id>, ?item=<id del juego>
  const initial = useMemo<Selection>(() => {
    const place = params.get("place");
    const poi = params.get("poi");
    const point = params.get("point");
    if (place && poiByHeist.has(place)) return { type: "poi", id: poiByHeist.get(place)!.id };
    if (poi && poiById.has(poi)) return { type: "poi", id: poi };
    if (point && pointById.has(point)) return { type: "point", id: point };
    return null;
  }, [params, poiByHeist, poiById, pointById]);

  const [selection, setSelection] = useState<Selection>(initial);
  const [hover, setHover] = useState<Selection>(null);
  const [filtersOn, setFiltersOn] = useState(() => new Set(FILTERS.filter((f) => f.on).map((f) => f.key)));
  const [itemFilter, setItemFilterState] = useState<string | null>(() => {
    const it = params.get("item");
    return it && itemById.has(it) ? it : null;
  });
  const [view, setView] = useState<View>(FULL);
  const [upp, setUpp] = useState(FRAME.w / 1000);
  // Zona del dibujo que se ve de verdad (en pantallas estrechas se ve más alto que el marco)
  const [box, setBox] = useState<{ x0: number; y0: number; x1: number; y1: number }>({
    x0: FRAME.x,
    y0: FRAME.y,
    x1: FRAME.x + FRAME.w,
    y1: FRAME.y + FRAME.h,
  });

  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, Vec>());
  const moved = useRef(0);
  const anim = useRef<number | null>(null);
  const live = useRef(view);
  useEffect(() => {
    live.current = view;
  }, [view]);

  const project = (x: number, y: number): Vec => ({ x: view.k * x + view.tx, y: view.k * y + view.ty });

  // Unidades del dibujo por píxel de pantalla (para que los iconos midan siempre lo mismo)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const update = () => {
      const ctm = svg.getScreenCTM();
      if (!ctm || !ctm.a) return;
      setUpp(1 / ctm.a);
      const r = svg.getBoundingClientRect();
      const inv = ctm.inverse();
      const a = new DOMPoint(r.left, r.top).matrixTransform(inv);
      const b = new DOMPoint(r.right, r.bottom).matrixTransform(inv);
      setBox({ x0: a.x, y0: a.y, x1: b.x, y1: b.y });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  const toUser = useCallback((clientX: number, clientY: number): Vec => {
    const ctm = svgRef.current!.getScreenCTM()!;
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }, []);

  // ── Animación suave hacia una vista ──
  const animateTo = useCallback((target: View) => {
    if (anim.current) cancelAnimationFrame(anim.current);
    const from = live.current;
    const start = performance.now();
    const step = (now: number) => {
      const e = easeOut(Math.min(1, (now - start) / 450));
      setView({ k: from.k + (target.k - from.k) * e, tx: from.tx + (target.tx - from.tx) * e, ty: from.ty + (target.ty - from.ty) * e });
      anim.current = e < 1 ? requestAnimationFrame(step) : null;
    };
    anim.current = requestAnimationFrame(step);
  }, []);
  const stopAnim = () => {
    if (anim.current) cancelAnimationFrame(anim.current);
    anim.current = null;
  };

  /** Vista con el punto (x, y) del mapa en el punto «at» de la pantalla y zoom k. */
  const viewOn = useCallback((x: number, y: number, k: number, at: Vec = C): View => clampView({ k, tx: at.x - k * x, ty: at.y - k * y }), []);

  // Rueda: zoom donde está el cursor
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAnim();
      const u = toUser(e.clientX, e.clientY);
      setView((v) => zoomView(v, u, e.deltaY < 0 ? 1.25 : 1 / 1.25));
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [toUser]);

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (pointers.current.size === 0) moved.current = 0;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    stopAnim();
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    if (pointers.current.size === 1) {
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      moved.current += Math.abs(dx) + Math.abs(dy);
      if (moved.current > 6) {
        // El puntero se captura solo al arrastrar, para no romper el clic en los iconos
        if (!svgRef.current!.hasPointerCapture(e.pointerId)) svgRef.current!.setPointerCapture(e.pointerId);
        setView((v) => clampView({ ...v, tx: v.tx + dx * upp, ty: v.ty + dy * upp }));
      }
    } else if (pointers.current.size === 2) {
      // Pellizco: zoom según cuánto cambia la distancia entre los dos dedos
      const pts = [...pointers.current.entries()];
      const [a, b] = pts.map(([id, p]) => (id === e.pointerId ? { x: e.clientX, y: e.clientY } : p));
      const [pa, pb] = pts.map(([, p]) => p);
      const before = Math.hypot(pa.x - pb.x, pa.y - pb.y);
      const after = Math.hypot(a.x - b.x, a.y - b.y);
      moved.current += 10;
      if (before > 0) {
        const u = toUser((a.x + b.x) / 2, (a.y + b.y) / 2);
        setView((v) => zoomView(v, u, after / before));
      }
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
  };

  // ── Selección ──
  const selectedPoi = selection?.type === "poi" ? poiById.get(selection.id) : undefined;
  const selectedPoint = selection?.type === "point" ? pointById.get(selection.id) : undefined;
  const focusHeist = selectedPoi?.heist_slug ?? selectedPoint?.heist_slug ?? null;

  /**
   * Parte del mapa que queda a la vista con el panel abierto (en unidades del dibujo):
   * en escritorio el panel tapa la derecha y en el móvil sube desde abajo.
   */
  const focusArea = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return { at: C, w: FRAME.w, h: FRAME.h };
    const r = svg.getBoundingClientRect();
    let { right, bottom } = r;
    if (window.matchMedia("(min-width: 1024px)").matches) right -= 23 * 16 + 24;
    else bottom = Math.max(r.top + 140, Math.min(r.bottom, window.innerHeight * 0.45));
    const a = toUser(r.left, r.top);
    const b = toUser(right, bottom);
    return { at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, w: b.x - a.x, h: b.y - a.y };
  }, [toUser]);

  /** Vista a la que ir al elegir algo (un edificio se ve «por dentro», llenando la parte visible del mapa). */
  const targetFor = useCallback(
    (s: NonNullable<Selection>, k0: number): View | null => {
      const area = focusArea();
      if (s.type === "poi") {
        const poi = poiById.get(s.id);
        if (!poi) return null;
        const b = poi.heist_slug ? BUILDINGS.find((x) => x.slug === poi.heist_slug) : undefined;
        if (b) {
          const k = Math.min(FIT_K, Math.max(2.5, 0.7 * Math.min(area.w / b.w, area.h / b.h)));
          return viewOn(b.x + b.w / 2, b.y + b.h / 2, k, area.at);
        }
        return viewOn(poi.x, poi.y, Math.max(k0, 3), area.at);
      }
      const p = pointById.get(s.id);
      return p ? viewOn(p.x, p.y, Math.max(k0, 4), area.at) : null;
    },
    [focusArea, pointById, poiById, viewOn],
  );

  /** En el móvil, subir el mapa arriba del todo para que se vea encima de la hoja del panel. */
  const mapToTop = () => {
    if (!window.matchMedia("(min-width: 1024px)").matches) svgRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
  };

  const select = (s: Selection, focus = true) => {
    setSelection(s);
    if (!s || !focus) return;
    mapToTop();
    const target = targetFor(s, live.current.k);
    if (target) animateTo(target);
  };

  const setItemFilter = (id: string | null) => {
    setItemFilterState(id);
    setSelection(null);
    if (id) animateTo(FULL);
  };

  // Al llegar con un lugar en la URL, llevar el mapa hasta él
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    if (!initial) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) svgRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    const target = targetFor(initial, 1);
    if (target) animateTo(target);
  }, [initial, targetFor, animateTo]);

  // Escape cierra el panel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelection(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const zoomBy = (f: number) => animateTo(zoomView(live.current, C, f));
  const resetView = () => {
    setSelection(null);
    animateTo(FULL);
  };

  // ── Qué se dibuja ──
  // En pantallas estrechas los iconos son algo más pequeños para que no se monten
  const compact = (box.x1 - box.x0) / upp < 640;
  const px = (n: number) => n * upp * (compact ? 0.82 : 1);
  const inView = (s: Vec, margin = 40) =>
    s.x > box.x0 - px(margin) && s.x < box.x1 + px(margin) && s.y > box.y0 - px(margin) && s.y < box.y1 + px(margin);

  const pointsWithItem = useMemo(
    () => (itemFilter ? data.points.filter((p) => p.loot.some((l) => l.item === itemFilter)) : []),
    [data.points, itemFilter],
  );
  const heistsWithItem = useMemo(
    () => new Set(pointsWithItem.map((p) => p.heist_slug).filter((s): s is string => !!s)),
    [pointsWithItem],
  );

  const detail = view.k >= DETAIL_K;
  // Lugares: los de los filtros encendidos; las cajas de fusibles solo dentro del edificio abierto o de cerca
  const visiblePois = data.pois.filter((p) => {
    if (p.kind === "fuse_box") return detail || (focusHeist !== null && p.heist_slug === focusHeist);
    const f = filterOfKind.get(p.kind);
    return !!f && filtersOn.has(f.key);
  });
  // Botín: solo dentro del edificio abierto, de cerca o al buscar un objeto (así el mapa queda limpio)
  const visiblePoints: MapPoint[] = itemFilter
    ? pointsWithItem
    : data.points.filter((p) => {
        const f = filterOfClass.get(p.cls);
        if (f) return filtersOn.has(f.key);
        return detail || (focusHeist !== null && p.heist_slug === focusHeist);
      });

  const tipTarget =
    hover?.type === "poi" ? poiById.get(hover.id) : hover?.type === "point" ? pointById.get(hover.id) : undefined;

  const hoverHandlers = (s: NonNullable<Selection>) => ({
    onPointerEnter: () => setHover(s),
    onPointerLeave: () => setHover((h) => (h?.id === s.id ? null : h)),
    onFocus: () => setHover(s),
    onBlur: () => setHover((h) => (h?.id === s.id ? null : h)),
  });

  const hint = itemFilter ? null : focusHeist ? t("hintDetail") : detail ? t("hintDetail") : t("hintZoom");

  return (
    <div className="flex flex-col gap-3">
      <MapToolbar
        data={data}
        items={items}
        filtersOn={filtersOn}
        setFiltersOn={setFiltersOn}
        setItemFilter={setItemFilter}
        onPick={(s) => select(s)}
      />

      <div className="relative h-[56dvh] min-h-[360px] overflow-hidden border lg:h-[min(calc(100dvh-13rem),56rem)]" style={{ background: INK.water }}>
        <svg
          ref={svgRef}
          viewBox={`${FRAME.x} ${FRAME.y} ${FRAME.w} ${FRAME.h}`}
          preserveAspectRatio="xMidYMid meet"
          role="application"
          aria-label={t("mapLabel")}
          className="block size-full scroll-mt-20 cursor-grab touch-none select-none active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClick={(e) => {
            if ((e.target as SVGElement).dataset.bg && moved.current < 6) setSelection(null);
          }}
        >
          <rect data-bg="1" x={box.x0 - 10} y={box.y0 - 10} width={box.x1 - box.x0 + 20} height={box.y1 - box.y0 + 20} fill={INK.water} />

          {/* Plano: costa, playa, calles, autopista y edificios (se escalan con el zoom) */}
          <g transform={`matrix(${view.k} 0 0 ${view.k} ${view.tx} ${view.ty})`}>
            <g pointerEvents="none">
              {Object.entries(ISLANDS).map(([k, d]) => (
                <path key={`h${k}`} d={d} fill={INK.waterLine} stroke={INK.waterLine} strokeWidth={110} strokeLinejoin="round" />
              ))}
              {Object.entries(ISLANDS).map(([k, d]) => (
                <path key={`s${k}`} data-bg="1" d={d} fill={INK.sand} stroke={INK.sand} strokeWidth={16} strokeLinejoin="round" />
              ))}
              {LAND.map((d, i) => (
                <path key={`l${i}`} data-bg="1" d={d} fill={INK.land} stroke={INK.land} strokeWidth={10} strokeLinejoin="round" />
              ))}
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {ROADS.map((d, i) => (
                  <path key={`w${i}`} d={d} stroke={INK.sidewalk} strokeWidth={62} />
                ))}
                {ROADS.map((d, i) => (
                  <path key={`r${i}`} d={d} stroke={INK.road} strokeWidth={46} />
                ))}
              </g>
              <path d={HIGHWAY} stroke={INK.sidewalk} strokeWidth={84} fill="none" />
              <path d={HIGHWAY} stroke={INK.highway} strokeWidth={66} fill="none" />
              <path d={HIGHWAY} stroke="white" strokeOpacity={0.8} strokeWidth={4} strokeDasharray="34 30" fill="none" />
            </g>
            {BUILDINGS.map((b) => {
              const poi = poiByHeist.get(b.slug) ?? poiById.get(b.slug);
              const on = !!poi && selectedPoi?.id === poi.id;
              const lit = itemFilter ? heistsWithItem.has(b.slug) : focusHeist === b.slug;
              return (
                <rect
                  key={b.slug}
                  x={b.x}
                  y={b.y}
                  width={b.w}
                  height={b.h}
                  rx={8}
                  fill={on || lit ? INK.buildingOn : INK.building}
                  stroke={on || lit ? "oklch(0.6 0.13 70)" : INK.buildingLine}
                  strokeWidth={px(on || lit ? 2 : 1) / view.k}
                  className={poi ? "cursor-pointer" : undefined}
                  onClick={() => poi && moved.current < 6 && select({ type: "poi", id: poi.id })}
                />
              );
            })}
          </g>

          {/* Nombres de los distritos, suaves, como en un plano */}
          {Object.entries(DISTRICT_LABELS).map(([key, pos]) => {
            const s = project(pos.x, pos.y);
            const d = DISTRICT_STYLE[key as DistrictKey];
            if (!d || !inView(s, 200) || view.k > 4) return null;
            return (
              <text
                key={key}
                x={s.x}
                y={s.y}
                textAnchor="middle"
                fill={INK.label}
                pointerEvents="none"
                className="font-heading font-black uppercase italic"
                style={{ fontSize: px(view.k > 2 ? 18 : 24), letterSpacing: px(2) }}
              >
                {t(`districts.${d.msg}` as never)}
              </text>
            );
          })}

          {/* Botín: un circulito por sitio, con la foto del objeto */}
          {visiblePoints.map((p) => {
            const s = project(p.x, p.y);
            if (!inView(s)) return null;
            const color = layerOfClass.get(p.cls)?.color ?? INK.icon;
            const on = selection?.type === "point" && selection.id === p.id;
            const first = p.loot.find((l) => l.item && itemById.get(l.item)?.image_url);
            const img = first ? itemById.get(first.item!)!.image_url : null;
            const r = px(on ? 14 : 10);
            const sel = { type: "point" as const, id: p.id };
            return (
              <g
                key={p.id}
                role="button"
                tabIndex={0}
                aria-label={localName(p, locale)}
                transform={`translate(${s.x} ${s.y})`}
                className="cursor-pointer outline-none"
                onClick={() => moved.current < 6 && select(sel, false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select(sel, false);
                  }
                }}
                {...hoverHandlers(sel)}
              >
                <circle r={r + px(4)} fill="transparent" />
                <circle r={r} fill="white" stroke={on ? "var(--primary)" : color} strokeWidth={px(on ? 3 : 2)} />
                {img ? (
                  <image href={img} x={-r * 0.82} y={-r * 0.82} width={r * 1.64} height={r * 1.64} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <ClassIcon cls={p.cls} x={-r * 0.6} y={-r * 0.6} width={r * 1.2} height={r * 1.2} color={color} strokeWidth={2.4} aria-hidden />
                )}
              </g>
            );
          })}

          {/* Lugares: iconos oscuros con borde blanco, como en el mapa del juego */}
          {visiblePois.map((p) => {
            const base = project(p.x, p.y);
            const inside = focusHeist !== null && p.heist_slug === focusHeist && p.kind !== "fuse_box";
            // Dentro del edificio abierto, su icono sube un poco para no tapar el botín
            const s = inside ? { x: base.x, y: base.y - px(26) } : base;
            if (!inView(s)) return null;
            const f = filterOfKind.get(p.kind);
            const tone = f?.tone ?? INK.icon;
            const on = selectedPoi?.id === p.id;
            const big = f?.key === "heists";
            const small = p.kind === "car_terminal" || p.kind === "fuse_box";
            const size = px(on ? 30 : big ? 26 : small ? 16 : 22);
            const dim = itemFilter !== null && !(p.heist_slug && heistsWithItem.has(p.heist_slug)) && !p.loot.includes(itemFilter);
            const sel = { type: "poi" as const, id: p.id };
            return (
              <g
                key={p.id}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={localName(p, locale)}
                transform={`translate(${s.x} ${s.y})`}
                opacity={dim ? 0.25 : 1}
                className="cursor-pointer outline-none"
                onClick={() => moved.current < 6 && select(sel)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select(sel);
                  }
                }}
                {...hoverHandlers(sel)}
              >
                <circle r={size * 0.75} fill="transparent" />
                {on && <circle r={size * 0.78} fill="var(--primary)" stroke="white" strokeWidth={px(2)} />}
                {/* Borde blanco: el mismo icono, más grueso y en blanco, debajo */}
                {!on && (
                  <KindIcon kind={p.kind} x={-size / 2} y={-size / 2} width={size} height={size} color="white" strokeWidth={6} aria-hidden />
                )}
                <KindIcon
                  kind={p.kind}
                  x={-size / 2 + (on ? size * 0.12 : 0)}
                  y={-size / 2 + (on ? size * 0.12 : 0)}
                  width={on ? size * 0.76 : size}
                  height={on ? size * 0.76 : size}
                  color={on ? "var(--primary-foreground)" : tone}
                  strokeWidth={2.3}
                  aria-hidden
                />
              </g>
            );
          })}

          {/* Nombre al pasar el ratón */}
          {tipTarget &&
            (() => {
              const s = project(tipTarget.x, tipTarget.y);
              const name = localName(tipTarget, locale);
              const w = px(Math.max(name.length * 7.4 + 24, 90));
              const below = s.y - px(60) < box.y0;
              return (
                <g transform={`translate(${s.x - w / 2} ${below ? s.y + px(22) : s.y - px(52)})`} pointerEvents="none">
                  <rect width={w} height={px(30)} rx={px(3)} fill="oklch(0.18 0.005 250 / 0.94)" />
                  <text x={px(12)} y={px(19.5)} fill="white" className="font-heading font-bold" style={{ fontSize: px(13) }}>
                    {name}
                  </text>
                </g>
              );
            })()}
        </svg>

        {/* Controles */}
        <div className="absolute top-3 right-3 flex flex-col border bg-background/90 backdrop-blur">
          <CtrlButton label={t("zoomIn")} onClick={() => zoomBy(1.6)}>
            <PlusIcon className="size-4" aria-hidden />
          </CtrlButton>
          <CtrlButton label={t("zoomOut")} onClick={() => zoomBy(1 / 1.6)}>
            <MinusIcon className="size-4" aria-hidden />
          </CtrlButton>
          <CtrlButton label={t("reset")} onClick={resetView}>
            <LocateFixedIcon className="size-4" aria-hidden />
          </CtrlButton>
        </div>

        {hint && (
          <p className="pointer-events-none absolute bottom-3 left-3 hidden bg-background/85 px-3 py-1 text-xs text-foreground/85 sm:block">
            {hint}
          </p>
        )}

        {itemFilter && (
          <div className="absolute top-3 left-3 flex max-w-[calc(100%-5rem)] items-center gap-2 border border-primary bg-background/95 px-3 py-1.5 text-sm">
            <span className="hidden text-muted-foreground sm:inline">{t("showingItem")}</span>
            <strong className="truncate">
              {itemById.get(itemFilter) ? localName(itemById.get(itemFilter)!, locale) : itemFilter}
            </strong>
            <span className="font-mono text-xs whitespace-nowrap text-primary">
              {pointsWithItem.length > 0
                ? t("pointsShort", { count: pointsWithItem.length })
                : t("placesShort", { count: data.pois.filter((p) => p.loot.includes(itemFilter)).length })}
            </span>
            <button type="button" onClick={() => setItemFilter(null)} className="text-muted-foreground hover:text-primary">
              <XIcon className="size-4" aria-hidden />
              <span className="sr-only">{t("clearItem")}</span>
            </button>
          </div>
        )}

        {(selectedPoi || selectedPoint) && (
          <MapPanel
            poi={selectedPoi}
            point={selectedPoint}
            data={data}
            itemById={itemById}
            heist={selectedPoi?.heist_slug ? heistBySlug.get(selectedPoi.heist_slug) : undefined}
            poiByHeist={poiByHeist}
            onSelect={(s) => select(s, s?.type === "poi")}
            onFindItem={setItemFilter}
            onClose={() => setSelection(null)}
          />
        )}
      </div>
    </div>
  );
}

function CtrlButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className="grid size-9 place-items-center border-b text-muted-foreground last:border-b-0 hover:bg-primary hover:text-primary-foreground"
    >
      {children}
      <span className="sr-only">{label}</span>
    </button>
  );
}

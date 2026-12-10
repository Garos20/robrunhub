"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { BoxIcon, LayersIcon, LocateFixedIcon, MapIcon, MinusIcon, PlusIcon, XIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { DISTRICT_STYLE, type DistrictKey, LAYERS, layerOfClass, layerOfKind } from "@/lib/map-layout";
import { BUILDINGS, DISTRICT_LABELS, FRAME, HIGHWAY, ISLANDS } from "@/lib/map-geometry";
import { localName, type MapData, type MapHeist, type MapItem, type MapPoint } from "@/lib/types/map";
import { ClassIcon, KindIcon } from "./loot-style";
import { MapPanel } from "./map-panel";
import { MapSidebar } from "./map-sidebar";

export type Selection = { type: "poi" | "point"; id: string } | null;

type View = { k: number; tx: number; ty: number };
type Vec = { x: number; y: number };

const MAX_K = 40;
/** Zoom máximo al encuadrar un edificio (luego se puede acercar más a mano). */
const FIT_K = 16;
const C: Vec = { x: FRAME.x + FRAME.w / 2, y: FRAME.y + FRAME.h / 2 };
const FULL: View = { k: 1, tx: 0, ty: 0 };
const FULL_3D: View = FULL;
/** Vista 3D: giro, aplastado vertical y un poco de zoom alrededor del centro. */
const TILT = { angle: -0.3, squash: 0.58, scale: 1 };
/** A partir de este zoom se ven los iconos de cada punto de botín. */
const DETAIL_K = 2.6;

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

/** Matriz de la proyección (2D = identidad, 3D = inclinada) según el avance t de 0 a 1. */
function tiltMatrix(t: number) {
  const { angle, squash, scale } = TILT;
  const c = Math.cos(angle) * scale, s = Math.sin(angle) * scale;
  const a = [c, -s, squash * s, squash * c];
  return [1 + (a[0] - 1) * t, a[1] * t, a[2] * t, 1 + (a[3] - 1) * t] as const;
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * Mapa interactivo de Looty Bay. Dibujo propio a partir de las posiciones de ROB RUN Wiki (con su permiso):
 * edificios, puntos de botín, zonas de venta y servicios en capas que se encienden y apagan.
 */
export function LootyBayMap({ data, items, heists }: { data: MapData; items: MapItem[]; heists: MapHeist[] }) {
  const t = useTranslations("Map");
  const locale = useLocale();
  const params = useSearchParams();

  const poiById = useMemo(() => new Map(data.pois.map((p) => [p.id, p])), [data.pois]);
  const pointById = useMemo(() => new Map(data.points.map((p) => [p.id, p])), [data.points]);
  const poiByHeist = useMemo(
    () => new Map(data.pois.filter((p) => p.heist_slug).map((p) => [p.heist_slug!, p])),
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
  const [layersOn, setLayersOn] = useState(() => new Set(LAYERS.filter((l) => l.on).map((l) => l.key)));
  const [itemFilter, setItemFilterState] = useState<string | null>(() => {
    const it = params.get("item");
    return it && itemById.has(it) ? it : null;
  });
  const [view, setView] = useState<View>(FULL);
  const [tilt, setTilt] = useState(0);
  const [upp, setUpp] = useState(FRAME.w / 1000);
  // Zona del dibujo que se ve de verdad (en pantallas estrechas se ve más alto que el marco)
  const [box, setBox] = useState<{ x0: number; y0: number; x1: number; y1: number }>({
    x0: FRAME.x,
    y0: FRAME.y,
    x1: FRAME.x + FRAME.w,
    y1: FRAME.y + FRAME.h,
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const is3d = tilt > 0.5;

  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, Vec>());
  const moved = useRef(0);
  const anim = useRef<number | null>(null);
  const live = useRef({ view, tilt });
  useEffect(() => {
    live.current = { view, tilt };
  }, [view, tilt]);

  // ── Proyección: mapa → pantalla (unidades del viewBox) ──
  const m = useMemo(() => tiltMatrix(tilt), [tilt]);
  const project = useCallback(
    (x: number, y: number): Vec => {
      const dx = x - C.x, dy = y - C.y;
      return {
        x: view.k * (C.x + m[0] * dx + m[1] * dy) + view.tx,
        y: view.k * (C.y + m[2] * dx + m[3] * dy) + view.ty,
      };
    },
    [m, view],
  );
  const landTransform = `matrix(${view.k * m[0]} ${view.k * m[2]} ${view.k * m[1]} ${view.k * m[3]} ${
    view.k * (C.x - m[0] * C.x - m[1] * C.y) + view.tx
  } ${view.k * (C.y - m[2] * C.x - m[3] * C.y) + view.ty})`;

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

  // ── Animación suave hacia una vista (y, si se pide, hacia 2D o 3D) ──
  const animateTo = useCallback((target: View, targetTilt?: number) => {
    if (anim.current) cancelAnimationFrame(anim.current);
    const from = live.current.view;
    const fromTilt = live.current.tilt;
    const start = performance.now();
    const step = (now: number) => {
      const e = easeOut(Math.min(1, (now - start) / 450));
      setView({ k: from.k + (target.k - from.k) * e, tx: from.tx + (target.tx - from.tx) * e, ty: from.ty + (target.ty - from.ty) * e });
      if (targetTilt !== undefined) setTilt(fromTilt + (targetTilt - fromTilt) * e);
      anim.current = e < 1 ? requestAnimationFrame(step) : null;
    };
    anim.current = requestAnimationFrame(step);
  }, []);
  const stopAnim = () => {
    if (anim.current) cancelAnimationFrame(anim.current);
    anim.current = null;
  };

  /** Vista con el punto (x, y) del mapa en el centro y zoom k. */
  const viewOn = useCallback((x: number, y: number, k: number, at: Vec = C): View => {
    const mm = tiltMatrix(live.current.tilt);
    const dx = x - C.x, dy = y - C.y;
    const px = C.x + mm[0] * dx + mm[1] * dy;
    const py = C.y + mm[2] * dx + mm[3] * dy;
    return clampView({ k, tx: at.x - k * px, ty: at.y - k * py });
  }, []);

  /** Zoom manteniendo fijo el punto u de la pantalla. */
  const zoomView = (v: View, u: Vec, factor: number): View => {
    const k = Math.min(MAX_K, Math.max(1, v.k * factor));
    return clampView({ k, tx: u.x - (k * (u.x - v.tx)) / v.k, ty: u.y - (k * (u.y - v.ty)) / v.k });
  };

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
    setSidebarOpen(false);
    if (!s || !focus) return;
    mapToTop();
    const target = targetFor(s, live.current.view.k);
    if (target) animateTo(target);
  };

  const setItemFilter = (id: string | null) => {
    setItemFilterState(id);
    setSelection(null);
    setSidebarOpen(false);
    if (id) animateTo(live.current.tilt > 0.5 ? FULL_3D : FULL);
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

  const toggle3d = () => animateTo(is3d ? FULL : FULL_3D, is3d ? 0 : 1);
  const zoomBy = (f: number) => animateTo(zoomView(live.current.view, C, f));
  const resetView = () => animateTo(live.current.tilt > 0.5 ? FULL_3D : FULL);

  // ── Qué se dibuja ──
  // En pantallas estrechas los iconos son algo más pequeños para que no se monten
  const compact = (box.x1 - box.x0) / upp < 640;
  const px = (n: number) => n * upp * (compact ? 0.8 : 1);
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

  // Edificios en pantalla, de más lejos a más cerca para pintar bien el volumen en 3D
  const buildingShapes = BUILDINGS.map((b) => {
    const corners = [project(b.x, b.y), project(b.x + b.w, b.y), project(b.x + b.w, b.y + b.h), project(b.x, b.y + b.h)];
    const lift = tilt * (60 + 24 * Math.sqrt(b.points)) * view.k * TILT.scale;
    return { ...b, corners, lift, cy: project(b.x + b.w / 2, b.y + b.h / 2).y };
  }).sort((a, b) => a.cy - b.cy);
  const liftOf = new Map(buildingShapes.map((b) => [b.slug, b.lift]));

  const detail = view.k >= DETAIL_K;
  const visiblePois = data.pois.filter((p) => {
    const layer = layerOfKind.get(p.kind);
    return layer && layersOn.has(layer.key);
  });
  const visiblePoints: MapPoint[] = is3d
    ? []
    : itemFilter
      ? pointsWithItem
      : data.points.filter((p) => {
          const layer = layerOfClass.get(p.cls);
          return layer && layersOn.has(layer.key);
        });

  const poly = (pts: Vec[]) => pts.map((p) => `${p.x},${p.y}`).join(" ");
  const tipTarget =
    hover?.type === "poi" ? poiById.get(hover.id) : hover?.type === "point" ? pointById.get(hover.id) : undefined;

  const hoverHandlers = (s: NonNullable<Selection>) => ({
    onPointerEnter: () => setHover(s),
    onPointerLeave: () => setHover((h) => (h?.id === s.id ? null : h)),
    onFocus: () => setHover(s),
    onBlur: () => setHover((h) => (h?.id === s.id ? null : h)),
  });

  return (
    <div className="hud-panel relative grid p-0 [--panel-bg:oklch(0.12_0.004_250)] max-lg:[clip-path:none] lg:grid-cols-[17rem_1fr] lg:overflow-hidden">
      <MapSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        data={data}
        items={items}
        layersOn={layersOn}
        setLayersOn={setLayersOn}
        itemFilter={itemFilter}
        setItemFilter={setItemFilter}
        onPick={(s) => select(s)}
        is3d={is3d}
        onToggle3d={toggle3d}
      />

      <div className="relative h-[68dvh] min-h-[420px] overflow-hidden bg-[oklch(0.17_0.03_240)] lg:h-[min(calc(100dvh-9rem),58rem)]">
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
          <defs>
            <pattern id="map-water" width="90" height="90" patternUnits="userSpaceOnUse">
              <path d="M0 45q22-14 45 0t45 0" fill="none" stroke="oklch(1 0 0 / 0.05)" strokeWidth="3" />
            </pattern>
            <pattern id="map-streets" width="150" height="150" patternUnits="userSpaceOnUse">
              <path d="M0 0H150M0 0V150" fill="none" stroke="oklch(1 0 0 / 0.07)" strokeWidth="16" />
            </pattern>
          </defs>
          <rect
            data-bg="1"
            x={FRAME.x - FRAME.w}
            y={FRAME.y - FRAME.h}
            width={FRAME.w * 3}
            height={FRAME.h * 3}
            fill="url(#map-water)"
          />

          {/* Tierra, calles y autopista (se transforman con el zoom y la vista 3D) */}
          <g transform={landTransform} pointerEvents="none">
            <g fill="oklch(0.5 0.07 80)" stroke="oklch(0.5 0.07 80)" strokeWidth="60" strokeLinejoin="round">
              {Object.entries(ISLANDS).map(([k, d]) => (
                <path key={k} d={d} />
              ))}
            </g>
            <g fill="oklch(0.23 0.005 250)">
              {Object.entries(ISLANDS).map(([k, d]) => (
                <path key={k} d={d} />
              ))}
            </g>
            <g fill="url(#map-streets)">
              {Object.entries(ISLANDS).map(([k, d]) => (
                <path key={k} d={d} />
              ))}
            </g>
            <path d={HIGHWAY} stroke="oklch(0.42 0.004 250)" strokeWidth="46" fill="none" />
            <path d={HIGHWAY} stroke="oklch(0.8 0.14 85 / 0.5)" strokeWidth="3" strokeDasharray="30 26" fill="none" />
          </g>

          {/* Edificios: huella en 2D, volumen en 3D (más alto cuanto más botín) */}
          {buildingShapes.map((b) => {
            const poi = poiByHeist.get(b.slug) ?? poiById.get(b.slug);
            const on = !!poi && selectedPoi?.id === poi.id;
            const lit = itemFilter ? heistsWithItem.has(b.slug) : focusHeist === b.slug;
            const top = b.corners.map((c) => ({ x: c.x, y: c.y - b.lift }));
            const base = on || lit ? "oklch(0.55 0.13 75)" : is3d ? "oklch(0.44 0.01 250)" : "oklch(0.36 0.008 250)";
            return (
              <g
                key={b.slug}
                className={poi ? "cursor-pointer" : undefined}
                onClick={() => poi && moved.current < 6 && select({ type: "poi", id: poi.id })}
              >
                {b.lift > 0.5 &&
                  b.corners.map((c, i) => {
                    const n = b.corners[(i + 1) % 4];
                    return (
                      <polygon
                        key={i}
                        points={poly([c, n, { x: n.x, y: n.y - b.lift }, { x: c.x, y: c.y - b.lift }])}
                        fill={`color-mix(in oklch, ${base} ${i % 2 ? 55 : 72}%, black)`}
                      />
                    );
                  })}
                <polygon
                  points={poly(top)}
                  fill={base}
                  fillOpacity={is3d ? 1 : on || lit ? 0.4 : 0.8}
                  stroke={on ? "var(--primary)" : "oklch(1 0 0 / 0.14)"}
                  strokeWidth={px(on ? 2 : 1)}
                />
              </g>
            );
          })}

          {/* Puntos de botín: puntitos de lejos, iconos de cerca o dentro del edificio elegido */}
          {visiblePoints.map((p) => {
            const s = project(p.x, p.y);
            if (!inView(s)) return null;
            const color = layerOfClass.get(p.cls)?.color ?? "white";
            const on = selection?.type === "point" && selection.id === p.id;
            const near = detail || itemFilter !== null || (focusHeist !== null && p.heist_slug === focusHeist);
            if (!near) {
              return <circle key={p.id} cx={s.x} cy={s.y} r={px(2.2)} fill={color} opacity="0.8" pointerEvents="none" />;
            }
            const first = p.loot.find((l) => l.item && itemById.get(l.item)?.image_url);
            const img = first ? itemById.get(first.item!)!.image_url : null;
            const r = px(on ? 15 : 11);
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
                <circle r={r} fill="oklch(0.13 0.004 250)" stroke={on ? "var(--primary)" : color} strokeWidth={px(on ? 2.5 : 1.8)} />
                {img ? (
                  <image href={img} x={-r * 0.82} y={-r * 0.82} width={r * 1.64} height={r * 1.64} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <ClassIcon cls={p.cls} x={-r * 0.58} y={-r * 0.58} width={r * 1.16} height={r * 1.16} color={color} strokeWidth={2.2} aria-hidden />
                )}
              </g>
            );
          })}

          {/* Lugares de interés */}
          {visiblePois.map((p) => {
            const lift = p.heist_slug ? (liftOf.get(p.heist_slug) ?? 0) : 0;
            const base = project(p.x, p.y);
            const s = { x: base.x, y: base.y - lift };
            if (!inView(s)) return null;
            const layer = layerOfKind.get(p.kind)!;
            const on = selectedPoi?.id === p.id;
            const small = p.kind === "car_terminal" || p.kind === "fuse_box";
            const dim =
              itemFilter !== null && !(p.heist_slug && heistsWithItem.has(p.heist_slug)) && !p.loot.includes(itemFilter);
            // Dentro de un edificio abierto, su icono se hace pequeño para no tapar el botín
            const inside = focusHeist !== null && p.heist_slug === focusHeist && !is3d;
            const r = px(on && !inside ? 17 : small || inside ? 9 : 14);
            const sel = { type: "poi" as const, id: p.id };
            return (
              <g
                key={p.id}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={localName(p, locale)}
                transform={`translate(${s.x} ${inside ? s.y - px(24) : s.y})`}
                opacity={dim ? 0.3 : 1}
                className="cursor-pointer outline-none [&:focus-visible_.ring]:stroke-primary"
                onClick={() => moved.current < 6 && select(sel)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select(sel);
                  }
                }}
                {...hoverHandlers(sel)}
              >
                <circle r={r + px(5)} fill="transparent" />
                {on && !inside && (
                  <circle
                    r={r + px(5)}
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth={px(2)}
                    className="animate-ping [transform-box:fill-box] [transform-origin:center]"
                  />
                )}
                <circle
                  className="ring"
                  r={r}
                  fill={on ? "var(--primary)" : "oklch(0.14 0.004 250)"}
                  stroke={on ? "var(--primary)" : layer.color}
                  strokeWidth={px(2.5)}
                />
                <KindIcon
                  kind={p.kind}
                  x={-r * 0.58}
                  y={-r * 0.58}
                  width={r * 1.16}
                  height={r * 1.16}
                  strokeWidth={2.2}
                  color={on ? "var(--primary-foreground)" : "oklch(0.95 0 0)"}
                  aria-hidden
                />
              </g>
            );
          })}

          {/* Nombres de los distritos */}
          {Object.entries(DISTRICT_LABELS).map(([key, pos]) => {
            const s = project(pos.x, pos.y);
            const d = DISTRICT_STYLE[key as DistrictKey];
            if (!d || !inView(s, 200)) return null;
            return (
              <text
                key={key}
                x={s.x}
                y={s.y}
                textAnchor="middle"
                fill={d.tone}
                stroke="oklch(0.12 0.02 240)"
                strokeWidth={px(4)}
                paintOrder="stroke"
                pointerEvents="none"
                className="font-heading font-bold uppercase"
                style={{ fontSize: px(view.k > 3 ? 13 : 17), letterSpacing: px(3) }}
              >
                {t(`districts.${d.msg}` as never)}
              </text>
            );
          })}

          {/* Nombre al pasar el ratón */}
          {tipTarget &&
            (() => {
              const lift = "kind" in tipTarget && tipTarget.heist_slug ? (liftOf.get(tipTarget.heist_slug) ?? 0) : 0;
              const base = project(tipTarget.x, tipTarget.y);
              const s = { x: base.x, y: base.y - lift };
              const name = localName(tipTarget, locale);
              const w = px(Math.max(name.length * 7.4 + 24, 90));
              const below = s.y - px(60) < box.y0;
              return (
                <g transform={`translate(${s.x - w / 2} ${below ? s.y + px(22) : s.y - px(52)})`} pointerEvents="none">
                  <rect width={w} height={px(30)} rx={px(3)} fill="oklch(0.1 0 0 / 0.94)" stroke="var(--primary)" strokeWidth={px(1)} />
                  <text x={px(12)} y={px(19.5)} fill="oklch(0.97 0 0)" className="font-heading font-bold" style={{ fontSize: px(13) }}>
                    {name}
                  </text>
                </g>
              );
            })()}
        </svg>

        {/* Controles */}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="absolute top-3 left-3 flex h-9 items-center gap-2 border bg-background/90 px-3 font-heading text-sm font-semibold tracking-wider uppercase backdrop-blur lg:hidden"
        >
          <LayersIcon className="size-4" aria-hidden />
          {t("layersButton")}
        </button>
        <div className="absolute top-3 right-3 flex flex-col gap-2 lg:right-auto lg:left-3">
          <div className="flex flex-col border bg-background/90 backdrop-blur">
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
          <button
            type="button"
            onClick={toggle3d}
            aria-pressed={is3d}
            title={t(is3d ? "view2d" : "view3d")}
            className="grid size-9 place-items-center border bg-background/90 backdrop-blur hover:bg-primary hover:text-primary-foreground"
          >
            {is3d ? <MapIcon className="size-4" aria-hidden /> : <BoxIcon className="size-4" aria-hidden />}
            <span className="sr-only">{t(is3d ? "view2d" : "view3d")}</span>
          </button>
        </div>

        <p className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 bg-background/80 px-3 py-1 text-xs whitespace-nowrap text-foreground/80 sm:block">
          {is3d ? t("hint3d") : detail || focusHeist ? t("hintDetail") : t("hintZoom")}
        </p>

        {itemFilter && (
          <div className="absolute top-14 left-1/2 flex max-w-[90%] -translate-x-1/2 items-center gap-2 border border-primary bg-background/95 px-3 py-1.5 text-sm lg:top-3">
            <span className="hidden text-muted-foreground sm:inline">{t("showingItem")}</span>
            <strong className="truncate">
              {itemById.get(itemFilter) ? localName(itemById.get(itemFilter)!, locale) : itemFilter}
            </strong>
            <span className="font-mono text-xs whitespace-nowrap text-primary">{pointsWithItem.length > 0
                ? t("pointsShort", { count: pointsWithItem.length })
                : t("placesShort", { count: data.pois.filter((p) => p.loot.includes(itemFilter)).length })}</span>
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

"use client";

import { useMemo, useState } from "react";
import { ArrowRightIcon, MapIcon, StoreIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { KindIcon } from "@/components/map/loot-style";
import { Link } from "@/i18n/navigation";
import { BUILDINGS, DISTRICT_LABELS, HIGHWAY, ISLANDS, LAND, ROADS } from "@/lib/map-geometry";
import { DISTRICT_STYLE, type DistrictKey } from "@/lib/map-layout";
import { heistTier, HEIST_TIERS, localized, type Heist, type HeistTier } from "@/lib/types/game";
import { cn } from "@/lib/utils";
import { Duration, GEAR_ICONS, PLACE_ICONS, placeKey, TIER_STYLE } from "./heists-list";

// Recorte del plano propio de Looty Bay donde están las tres islas.
const VIEW = { x: 180, y: 120, w: 3860, h: 3140 };
const pct = (v: number, from: number, size: number) => (((v - from) / size) * 100).toFixed(3);

// Paleta nocturna del plano (la misma estructura que INK en /map).
const NIGHT = {
  water: "oklch(0.19 0.03 225)",
  shallow: "oklch(0.23 0.04 210)",
  sand: "oklch(0.33 0.035 80)",
  land: "oklch(0.25 0.008 70)",
  sidewalk: "oklch(0.47 0.006 80)",
  road: "oklch(0.35 0.005 80)",
  highway: "oklch(0.32 0.005 80)",
  building: "oklch(0.3 0.006 70)",
  buildingLine: "oklch(0.37 0.006 70)",
  buildingOn: "oklch(0.42 0.07 78)",
  label: "oklch(0.9 0.02 80 / 0.3)",
};

const TIER_BORDER: Record<HeistTier, string> = {
  none: "border-ok",
  mini_drill: "border-primary",
  drill: "border-danger",
};

const TIER_FILL: Record<HeistTier, string> = {
  none: "bg-ok",
  mini_drill: "bg-primary",
  drill: "bg-danger",
};

/** «La mesa del golpe»: el plano con cada robo marcado y la ficha del que elijas. */
export function HeistBoard({ heists, kinds }: { heists: Heist[]; kinds: Record<string, string> }) {
  const t = useTranslations("Heists");
  const tm = useTranslations("Map");
  const locale = useLocale();

  // Orden por botín: el n.º 1 es el que más paga.
  const ranked = useMemo(
    () => [...heists].sort((a, b) => (b.loot_max ?? 0) - (a.loot_max ?? 0)),
    [heists],
  );
  const spots = useMemo(() => {
    const where = new Map(BUILDINGS.map((b) => [b.slug, b]));
    const values = ranked.map((h) => h.loot_max ?? 0).filter((v) => v > 0);
    const lo = Math.log10(Math.min(...values));
    const hi = Math.log10(Math.max(...values));
    return ranked.flatMap((h, i): Spot[] => {
      const b = where.get(h.slug);
      if (!b) return [];
      const k = h.loot_max ? (Math.log10(h.loot_max) - lo) / (hi - lo || 1) : 0;
      return [{ heist: h, rank: i + 1, x: b.x + b.w / 2, y: b.y + b.h / 2, size: Math.round(24 + k * 26), tier: heistTier(h) }];
    });
  }, [ranked]);

  const [selected, setSelected] = useState(ranked[0]?.slug ?? null);
  const [tier, setTier] = useState<HeistTier | "all">("all");
  const current = spots.find((s) => s.heist.slug === selected) ?? spots[0];

  return (
    <section aria-label={t("board.label")} className="relative isolate overflow-hidden border-b bg-[oklch(0.13_0.01_70)]">
      {/* Retícula de plano, muy tenue */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.07] [background-image:linear-gradient(to_right,var(--color-primary)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-primary)_1px,transparent_1px)] [background-size:64px_64px]"
      />
      {/* Móvil: título, plano, ficha. Escritorio: título y ficha a la izquierda, plano a la derecha. */}
      <div className="mx-auto grid max-w-[96rem] grid-cols-[minmax(0,1fr)] lg:grid-cols-[27rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="px-4 pt-12 md:px-8 lg:col-start-1 lg:row-start-1 lg:border-r lg:pt-16">
          <p className="eyebrow">{t("hero.eyebrow")}</p>
          <h1 className="mt-4 text-[clamp(3.6rem,8vw,7rem)] leading-[0.82] font-extrabold uppercase">
            {t("hero.title", { count: heists.length })}
          </h1>
          <p className="voice mt-4 max-w-sm text-2xl leading-snug text-foreground/75">{t("board.tagline")}</p>
        </div>
        <div className="flex flex-col px-4 md:px-8 lg:col-start-1 lg:row-start-2 lg:border-r">
          {current && <Dossier spot={current} total={spots.length} />}
        </div>

        {/* Plano */}
        <div className="relative px-4 pt-8 pb-2 md:px-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:py-12">
          <div className="relative mx-auto aspect-[3860/3140] w-full max-w-5xl overflow-hidden border border-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
            {/* Looty Bay de noche: el mismo plano propio de /map (agua, playa, calles con bordillo, autopista), en tonos oscuros */}
            <svg aria-hidden viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className="absolute inset-0 size-full">
              <rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} fill={NIGHT.water} />
              {Object.entries(ISLANDS).map(([k, d]) => (
                <path key={`h${k}`} d={d} fill={NIGHT.shallow} stroke={NIGHT.shallow} strokeWidth={110} strokeLinejoin="round" />
              ))}
              {Object.entries(ISLANDS).map(([k, d]) => (
                <path key={`s${k}`} d={d} fill={NIGHT.sand} stroke={NIGHT.sand} strokeWidth={16} strokeLinejoin="round" />
              ))}
              {LAND.map((d, i) => (
                <path key={`l${i}`} d={d} fill={NIGHT.land} stroke={NIGHT.land} strokeWidth={10} strokeLinejoin="round" />
              ))}
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {ROADS.map((d, i) => (
                  <path key={`w${i}`} d={d} stroke={NIGHT.sidewalk} strokeWidth={62} />
                ))}
                {ROADS.map((d, i) => (
                  <path key={`r${i}`} d={d} stroke={NIGHT.road} strokeWidth={46} />
                ))}
              </g>
              <path d={HIGHWAY} stroke={NIGHT.sidewalk} strokeWidth={84} fill="none" />
              <path d={HIGHWAY} stroke={NIGHT.highway} strokeWidth={66} fill="none" />
              <path d={HIGHWAY} stroke="oklch(0.8 0.15 78 / 0.55)" strokeWidth={4} strokeDasharray="34 30" fill="none" />
              {BUILDINGS.map((b) => {
                const lit = b.slug === current?.heist.slug;
                return (
                  <rect
                    key={b.slug}
                    x={b.x}
                    y={b.y}
                    width={b.w}
                    height={b.h}
                    rx={8}
                    fill={lit ? NIGHT.buildingOn : NIGHT.building}
                    stroke={lit ? "oklch(0.8 0.15 78)" : NIGHT.buildingLine}
                    strokeWidth={lit ? 6 : 3}
                  />
                );
              })}
              {Object.entries(DISTRICT_LABELS).map(([key, pos]) => {
                const d = DISTRICT_STYLE[key as DistrictKey];
                return (
                  <text
                    key={key}
                    x={pos.x}
                    y={pos.y}
                    textAnchor="middle"
                    fill={NIGHT.label}
                    fontSize={84}
                    letterSpacing={6}
                    className="font-heading font-black uppercase italic"
                  >
                    {d ? tm(`districts.${d.msg}` as never) : key}
                  </text>
                );
              })}
            </svg>

            {spots.map((s) => {
              const on = s.heist.slug === current?.heist.slug;
              const dim = tier !== "all" && s.tier !== tier;
              const { name } = localized(s.heist, locale);
              return (
                <button
                  key={s.heist.slug}
                  type="button"
                  onClick={() => setSelected(s.heist.slug)}
                  aria-pressed={on}
                  aria-label={t("board.pin", { rank: s.rank, name })}
                  title={name}
                  style={{
                    left: `${pct(s.x, VIEW.x, VIEW.w)}%`,
                    top: `${pct(s.y, VIEW.y, VIEW.h)}%`,
                    // Escala con el plano (diseñado para ~960 px de ancho), con un mínimo tocable
                    width: `min(${s.size}px, max(18px, ${((s.size / 960) * 100).toFixed(2)}%))`,
                  }}
                  className={cn(
                    "group absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full transition-[opacity,transform] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground",
                    dim ? "opacity-15" : "hover:scale-125",
                    on && "z-10 scale-125",
                  )}
                >
                  {on && <span className={cn("absolute -inset-1 rounded-full opacity-30", TIER_FILL[s.tier], "animate-ping")} aria-hidden />}
                  {/* Icono del sitio, como en el mapa: ficha oscura con borde del color del nivel */}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-0 flex items-center justify-center rounded-full border-2 shadow-[0_4px_12px_rgba(0,0,0,0.6)] transition-colors",
                      TIER_BORDER[s.tier],
                      on ? TIER_FILL[s.tier] : "bg-[oklch(0.17_0.01_70)] group-hover:bg-[oklch(0.24_0.01_70)]",
                    )}
                  >
                    <KindIcon
                      kind={kinds[s.heist.slug] ?? ""}
                      className={cn("size-[56%]", on ? "text-background" : TIER_STYLE[s.tier].text)}
                      strokeWidth={2.2}
                    />
                  </span>
                  {on && (
                    <span className={cn("absolute top-1/2 -translate-y-1/2", (s.x - VIEW.x) / VIEW.w > 0.6 ? "right-full mr-3" : "left-full ml-3")}>
                      <span className="block border border-foreground/20 bg-background/90 px-2 py-1 font-heading text-xs font-semibold tracking-wider whitespace-nowrap uppercase backdrop-blur">
                        {name}
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Filtro por nivel + leyenda */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 md:mt-2">
            <div role="group" aria-label={t("board.filter")} className="flex flex-wrap gap-x-6 gap-y-2">
              {(["all", ...HEIST_TIERS] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={tier === k}
                  onClick={() => setTier(k)}
                  className={cn(
                    "eyebrow inline-flex items-center gap-2 border-b pb-1 transition-colors",
                    tier === k ? "border-foreground text-foreground" : "border-transparent hover:text-foreground",
                  )}
                >
                  {k !== "all" && <span className={cn("size-2 rounded-full", TIER_FILL[k])} aria-hidden />}
                  {k === "all" ? t("allDistricts") : t(`tiers.${k}`)}
                </button>
              ))}
            </div>
            <p className="font-mono text-[11px] text-muted-foreground">{t("board.legend")}</p>
          </div>
        </div>

      </div>
    </section>
  );

}

type Spot = { heist: Heist; rank: number; x: number; y: number; size: number; tier: HeistTier };

function Dossier({ spot, total }: { spot: Spot; total: number }) {
    const t = useTranslations("Heists");
    const format = useFormatter();
    const locale = useLocale();
    const h = spot.heist;
    const { name } = localized(h, locale);
    const Place = PLACE_ICONS[placeKey(h.slug) ?? ""] ?? StoreIcon;
    const money = (v: number) => format.number(v);
    return (
      <aside aria-live="polite" className="mt-4 flex flex-1 flex-col border-t pt-6 pb-10 lg:mt-10">
        <p className="flex items-center justify-between font-mono text-xs text-muted-foreground">
          <span>{t("board.rank", { rank: spot.rank, total })}</span>
          <span className={TIER_STYLE[spot.tier].text}>{t(`tiers.${spot.tier}`)}</span>
        </p>
        <p className="eyebrow mt-6 flex items-center gap-2">
          <Place className="size-3.5" aria-hidden />
          {h.district ?? "—"}
        </p>
        <h2 className="mt-2 font-display text-4xl leading-[0.9] font-extrabold uppercase md:text-5xl">{name}</h2>

        <dl className="mt-6 grid grid-cols-2">
          <div className="col-span-2 border-t py-4">
            <dt className="eyebrow">{t("loot")}</dt>
            <dd className="mt-2 font-mono text-2xl tracking-tight whitespace-nowrap tabular-nums">
              {h.loot_max === null ? (
                "—"
              ) : (
                <>
                  {h.loot_min !== null && h.loot_min !== h.loot_max && (
                    <span className="text-foreground/60">{money(h.loot_min)} – </span>
                  )}
                  {money(h.loot_max)} <span className="text-primary">$</span>
                </>
              )}
            </dd>
          </div>
          <div className="border-t py-4 pr-4">
            <dt className="eyebrow">{t("time")}</dt>
            <dd className="mt-2 font-mono text-2xl tracking-tight">
              {h.time_seconds === null ? "—" : <Duration seconds={h.time_seconds} />}
            </dd>
          </div>
          <div className="border-t border-l py-4 pl-4">
            <dt className="eyebrow">{t("board.gear")}</dt>
            <dd className="mt-2 flex flex-col gap-1.5">
              {h.gear.length === 0 ? (
                <span className="voice text-xl text-ok">{t("noGearNeeded")}</span>
              ) : (
                h.gear.map((g) => {
                  const GearIcon = GEAR_ICONS[g];
                  return (
                    <span key={g} className="inline-flex min-w-0 items-start gap-2 text-xs">
                      <GearIcon className="size-4 text-muted-foreground" aria-hidden />
                      {t(`gearLabels.${g}`)}
                    </span>
                  );
                })
              )}
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-4 border-t pt-5">
          <Link
            href={`/heists/${h.slug}`}
            className="inline-flex items-center gap-2 bg-primary px-3.5 py-2.5 font-mono text-xs font-bold tracking-widest text-primary-foreground uppercase transition-colors hover:bg-primary/85"
          >
            {t("detail.fullFile")}
            <ArrowRightIcon className="size-3.5" aria-hidden />
          </Link>
          <Link
            href={{ pathname: "/map", query: { place: h.slug } }}
            className="eyebrow inline-flex items-center gap-2 text-foreground transition-colors hover:text-primary"
          >
            <MapIcon className="size-3.5" aria-hidden />
            {t("board.onMap")}
          </Link>

        </div>
      </aside>
    );
  }


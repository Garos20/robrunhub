"use client";

import { useMemo, useState } from "react";
import { ArrowRightIcon, Building2Icon, MapIcon, Rotate3dIcon, XIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Item } from "@/lib/types/items";
import {
  buildingName,
  DISTRICTS,
  itemInGroup,
  type LootGroup,
  lootGroupName,
  type MapBuilding,
  type MapLoot,
} from "@/lib/types/map";
import { cn } from "@/lib/utils";
import { lootIcon } from "./loot-style";

type Selection = { kind: "district"; key: string } | { kind: "building"; slug: string } | null;
type Tally = { points: number; byGroup: Map<string, number> };

const emptyTally = (): Tally => ({ points: 0, byGroup: new Map() });
const add = (t: Tally, group: string, points: number) => {
  t.points += points;
  t.byGroup.set(group, (t.byGroup.get(group) ?? 0) + points);
};
/** Altura del bloque en 3D según cuánto botín tiene. */
const blockHeight = (points: number) => Math.min(64, 8 + Math.sqrt(points) * 6);

/**
 * Mapa del botín: esquema propio de los 4 distritos y sus edificios (no a escala).
 * Al elegir un edificio, un distrito o un tipo de botín, el panel dice qué hay y dónde.
 */
export function LootMap({
  groups,
  loot,
  buildings,
  items,
  onShowItems,
}: {
  groups: LootGroup[];
  loot: MapLoot[];
  buildings: MapBuilding[];
  items: Pick<Item, "game_id" | "category">[];
  onShowItems: (groupKey: string) => void;
}) {
  const t = useTranslations("Items.map");
  const locale = useLocale();
  const format = useFormatter();
  const initialBuilding = useSearchParams().get("building");
  const [is3d, setIs3d] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection>(
    initialBuilding && buildings.some((b) => b.slug === initialBuilding) ? { kind: "building", slug: initialBuilding } : null,
  );

  const groupByKey = useMemo(() => new Map(groups.map((g) => [g.key, g])), [groups]);
  const itemCount = useMemo(
    () => new Map(groups.map((g) => [g.key, items.filter((i) => itemInGroup(i, g)).length])),
    [groups, items],
  );

  // Recuento por edificio, por distrito (con y sin calle) y total
  const { byBuilding, byDistrict, street, total } = useMemo(() => {
    const byBuilding = new Map<string, Tally>();
    const byDistrict = new Map<string, Tally>();
    const street = new Map<string, Tally>();
    const total = emptyTally();
    for (const l of loot) {
      if (!byDistrict.has(l.district)) byDistrict.set(l.district, emptyTally());
      add(byDistrict.get(l.district)!, l.loot_group, l.points);
      add(total, l.loot_group, l.points);
      const target = l.heist_slug ?? `street:${l.district}`;
      const map = l.heist_slug ? byBuilding : street;
      if (!map.has(target)) map.set(target, emptyTally());
      add(map.get(target)!, l.loot_group, l.points);
    }
    return { byBuilding, byDistrict, street, total };
  }, [loot]);

  const buildingsOf = (district: string) =>
    buildings
      .filter((b) => b.district === district && byBuilding.has(b.slug))
      .sort((a, b) => byBuilding.get(b.slug)!.points - byBuilding.get(a.slug)!.points);

  const shortName = (b: MapBuilding) => {
    const parts = buildingName(b, locale).split(" · ");
    return parts.filter((p, i) => i === 0 || !DISTRICTS.some((d) => d.key === p)).join(" · ");
  };
  const districtName = (key: string) =>
    key === "Downtown"
      ? t("districts.downtown")
      : key === "Sunny Beach"
        ? t("districts.sunnyBeach")
        : key === "Palmside"
          ? t("districts.palmside")
          : key === "Loraine Hills"
            ? t("districts.loraineHills")
            : key;

  // Panel: lo que está seleccionado
  const selectedBuilding = selection?.kind === "building" ? buildings.find((b) => b.slug === selection.slug) : undefined;
  const panelTally =
    selection?.kind === "building"
      ? byBuilding.get(selection.slug)
      : selection?.kind === "district"
        ? byDistrict.get(selection.key)
        : total;
  const panelGroups = [...(panelTally?.byGroup ?? new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const maxGroup = panelGroups[0]?.[1] ?? 1;

  // Con un tipo de botín elegido: dónde hay más
  const whereFilter = filter
    ? buildings
        .map((b) => ({ b, n: byBuilding.get(b.slug)?.byGroup.get(filter) ?? 0 }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n)
    : [];
  const filterGroup = filter ? groupByKey.get(filter) : undefined;

  const select = (s: Selection) => setSelection((cur) => (JSON.stringify(cur) === JSON.stringify(s) ? null : s));

  return (
    <section aria-labelledby="loot-map-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="loot-map-title" className="flex items-center gap-3 font-heading text-2xl font-bold uppercase">
            <span aria-hidden className="hazard h-4 w-8" />
            {t("title")}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <div role="group" aria-label={t("view")} className="flex shrink-0 border">
          {([false, true] as const).map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={is3d === v}
              onClick={() => setIs3d(v)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 font-heading text-sm font-semibold tracking-wider uppercase transition-colors",
                is3d === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v ? <Rotate3dIcon className="size-4" aria-hidden /> : <MapIcon className="size-4" aria-hidden />}
              {v ? "3D" : "2D"}
            </button>
          ))}
        </div>
      </div>

      {/* ¿Qué buscas? — tipos de botín */}
      <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <div role="group" aria-label={t("lootTypes")} className="flex w-max gap-1.5 sm:w-auto sm:flex-wrap">
          {groups
            .filter((g) => total.byGroup.has(g.key))
            .map((g) => {
              const Icon = lootIcon(g.key);
              const active = filter === g.key;
              return (
                <button
                  key={g.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilter(active ? null : g.key);
                    setSelection(null);
                  }}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium transition-colors",
                    active ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground hover:border-primary/50 hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {lootGroupName(g, locale)}
                </button>
              );
            })}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        {/* Tablero */}
        <div className="hud-panel relative overflow-hidden p-2 [--panel-bg:oklch(0.11_0.01_240)] sm:p-4">
          <div className="[perspective:1600px]">
            <div
              className="relative aspect-[4/3] w-full transition-transform duration-700 [transform-style:preserve-3d] sm:aspect-[16/11]"
              style={{ transform: is3d ? "rotateX(56deg) rotateZ(-32deg) scale(0.8)" : "none" }}
            >
              {/* Cuadrícula de calles y la costa */}
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(oklch(1_0_0/0.05)_1px,transparent_1px),linear-gradient(90deg,oklch(1_0_0/0.05)_1px,transparent_1px)] bg-[size:24px_24px]"
              />
              <div aria-hidden className="absolute inset-y-0 left-0 w-[3%] bg-[oklch(0.45_0.08_230/0.35)]" />
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-[3%] bg-[oklch(0.45_0.08_230/0.35)]" />

              {DISTRICTS.map((d) => {
                const tally = byDistrict.get(d.key);
                if (!tally) return null;
                const list = buildingsOf(d.key);
                const streetTally = street.get(`street:${d.key}`);
                const districtOn = selection?.kind === "district" && selection.key === d.key;
                return (
                  <div
                    key={d.key}
                    className="absolute flex flex-col gap-1 border border-dashed p-1.5 [transform-style:preserve-3d] sm:gap-2 sm:p-2.5"
                    style={{
                      left: `${d.x}%`,
                      top: `${d.y}%`,
                      width: `${d.w}%`,
                      height: `${d.h}%`,
                      borderColor: districtOn ? "var(--primary)" : `color-mix(in oklch, ${d.tone} 55%, transparent)`,
                      background: `color-mix(in oklch, ${d.tone} 9%, transparent)`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => select({ kind: "district", key: d.key })}
                      aria-pressed={districtOn}
                      className="flex items-center justify-between gap-2 text-left font-heading text-[10px] font-bold tracking-wider uppercase sm:text-xs"
                      style={{ color: d.tone }}
                    >
                      <span className="truncate">{districtName(d.key)}</span>
                      <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">
                        {format.number(tally.points)}
                      </span>
                    </button>
                    <div
                      className="grid min-h-0 flex-1 auto-rows-fr gap-1 [transform-style:preserve-3d] sm:gap-2"
                      style={{ gridTemplateColumns: `repeat(${d.cols}, minmax(0, 1fr))` }}
                    >
                      {list.map((b) => {
                        const bt = byBuilding.get(b.slug)!;
                        const on = selection?.kind === "building" && selection.slug === b.slug;
                        const match = filter ? (bt.byGroup.get(filter) ?? 0) > 0 : true;
                        const h = blockHeight(filter ? (bt.byGroup.get(filter) ?? 0) * 4 : bt.points);
                        const top = on
                          ? "var(--primary)"
                          : match
                            ? `color-mix(in oklch, ${d.tone} ${filter ? 70 : 35}%, oklch(0.2 0 0))`
                            : "oklch(0.2 0 0)";
                        return (
                          <button
                            key={b.slug}
                            type="button"
                            onClick={() => select({ kind: "building", slug: b.slug })}
                            aria-pressed={on}
                            aria-label={t("buildingLabel", { name: buildingName(b, locale), points: bt.points })}
                            title={buildingName(b, locale)}
                            className="group relative min-h-0 [transform-style:preserve-3d]"
                          >
                            {is3d && match && (
                              <>
                                <span
                                  aria-hidden
                                  className="absolute inset-x-0 bottom-0 origin-bottom"
                                  style={{ height: h, transform: "rotateX(-90deg)", background: `color-mix(in oklch, ${top} 60%, black)` }}
                                />
                                <span
                                  aria-hidden
                                  className="absolute inset-y-0 right-0 origin-right"
                                  style={{ width: h, transform: "rotateY(90deg)", background: `color-mix(in oklch, ${top} 40%, black)` }}
                                />
                              </>
                            )}
                            <span
                              className={cn(
                                "absolute inset-0 flex flex-col justify-between overflow-hidden border p-1 text-left transition-colors sm:p-1.5",
                                on ? "border-primary text-primary-foreground" : match ? "border-white/15 group-hover:border-primary" : "border-white/5 text-muted-foreground/40",
                              )}
                              style={{ background: top, transform: is3d && match ? `translateZ(${h}px)` : undefined }}
                            >
                              <span className="line-clamp-2 hidden text-[10px] leading-tight font-semibold sm:block">{shortName(b)}</span>
                              <span className="font-mono text-[9px] opacity-80 sm:text-[10px]">
                                {filter ? (bt.byGroup.get(filter) ?? 0) : bt.points}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {streetTally && (
                      <p className="hidden truncate font-mono text-[10px] text-muted-foreground sm:block">
                        {t("street", { count: streetTally.points })}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Building2Icon className="size-3.5" aria-hidden />
            {t("schematic")}
          </p>
        </div>

        {/* Panel de lo elegido */}
        <aside className="hud-panel flex flex-col gap-4 p-5 lg:max-h-[38rem] lg:overflow-y-auto" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="hud-label">
                {selectedBuilding
                  ? districtName(selectedBuilding.district ?? "")
                  : selection?.kind === "district"
                    ? t("district")
                    : filterGroup
                      ? t("whereTitle")
                      : t("wholeMap")}
              </p>
              <h3 className="mt-1 font-heading text-2xl leading-tight font-bold uppercase">
                {selectedBuilding
                  ? buildingName(selectedBuilding, locale)
                  : selection?.kind === "district"
                    ? districtName(selection.key)
                    : filterGroup
                      ? lootGroupName(filterGroup, locale)
                      : t("lootTitle")}
              </h3>
              {!filterGroup || selection ? (
                <p className="mt-1 text-sm text-muted-foreground">{t("points", { count: panelTally?.points ?? 0 })}</p>
              ) : null}
            </div>
            {selection && (
              <button
                type="button"
                onClick={() => setSelection(null)}
                aria-label={t("clear")}
                className="grid size-8 shrink-0 place-items-center border text-muted-foreground hover:border-primary hover:text-primary"
              >
                <XIcon className="size-4" aria-hidden />
              </button>
            )}
          </div>

          {selectedBuilding && (
            <Link
              href={{ pathname: "/heists", hash: selectedBuilding.slug }}
              className="hud-cut inline-flex w-fit items-center gap-2 bg-primary px-4 py-2 font-heading text-sm font-bold tracking-wider text-primary-foreground uppercase hover:bg-hazard"
            >
              {t("seeHeist")}
              <ArrowRightIcon className="size-4" aria-hidden />
            </Link>
          )}

          {filterGroup && !selection ? (
            <>
              <ol className="flex flex-col gap-1">
                {whereFilter.map(({ b, n }, i) => (
                  <li key={b.slug}>
                    <button
                      type="button"
                      onClick={() => select({ kind: "building", slug: b.slug })}
                      className="flex w-full items-center gap-3 border border-transparent px-2 py-1.5 text-left text-sm hover:border-border hover:bg-muted/30"
                    >
                      <span className="w-5 font-mono text-xs text-muted-foreground">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{buildingName(b, locale)}</span>
                      <span className="font-mono text-xs text-primary">{n}</span>
                    </button>
                  </li>
                ))}
              </ol>
              {(itemCount.get(filterGroup.key) ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => onShowItems(filterGroup.key)}
                  className="inline-flex w-fit items-center gap-2 border border-primary/50 px-3 py-1.5 text-sm text-primary hover:bg-primary/10"
                >
                  {t("showItems", { count: itemCount.get(filterGroup.key) ?? 0 })}
                  <ArrowRightIcon className="size-4" aria-hidden />
                </button>
              )}
            </>
          ) : (
            <ul className="flex flex-col gap-2">
              {panelGroups.map(([key, n]) => {
                const g = groupByKey.get(key);
                if (!g) return null;
                const Icon = lootIcon(key);
                const count = itemCount.get(key) ?? 0;
                return (
                  <li key={key} className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-sm">
                      <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{lootGroupName(g, locale)}</span>
                      {count > 0 && (
                        <button
                          type="button"
                          onClick={() => onShowItems(key)}
                          className="text-xs text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
                        >
                          {t("itemsShort", { count })}
                        </button>
                      )}
                      <span className="w-8 text-right font-mono text-xs">{n}</span>
                    </div>
                    <div className="h-1 bg-black/40" aria-hidden>
                      <span className="hazard block h-full" style={{ width: `${(n / maxGroup) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {selection?.kind === "district" && (
            <div className="flex flex-col gap-1">
              <p className="hud-label">{t("buildings")}</p>
              {buildingsOf(selection.key).map((b) => (
                <button
                  key={b.slug}
                  type="button"
                  onClick={() => select({ kind: "building", slug: b.slug })}
                  className="flex items-center justify-between gap-2 px-2 py-1 text-left text-sm hover:bg-muted/30"
                >
                  <span className="truncate">{buildingName(b, locale)}</span>
                  <span className="font-mono text-xs text-muted-foreground">{byBuilding.get(b.slug)?.points}</span>
                </button>
              ))}
            </div>
          )}

          <p className="mt-auto text-[11px] text-muted-foreground">{t("pointsHint")}</p>
        </aside>
      </div>
    </section>
  );
}

"use client";

import { createElement, useMemo } from "react";
import { ArrowRightIcon, ClockIcon, WrenchIcon, XIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { GameImage } from "@/components/game/game-image";
import { NO_RARITY, RARITY_STYLE } from "@/components/items/item-style";
import { Link } from "@/i18n/navigation";
import { DISTRICT_STYLE, type DistrictKey, PLACES, type PlaceType } from "@/lib/map-layout";
import { itemName } from "@/lib/types/items";
import {
  buildingName,
  itemInGroup,
  type LootGroup,
  lootGroupName,
  type MapItem,
  type MapPlace,
} from "@/lib/types/map";
import { cn } from "@/lib/utils";
import { lootIcon, PLACE_ICONS } from "./loot-style";

export type PlaceTally = { total: number; byGroup: Map<string, number> };

/** Tipos de botín que son sitios para abrir o registrar, no objetos concretos. */
const SPOTS = new Set(["safes", "containers", "doors"]);
const CARDS = 4;

function useDistrictName() {
  const t = useTranslations("Map");
  return (district: string | null) => {
    const d = DISTRICT_STYLE[district as DistrictKey];
    return d ? t(`districts.${d.msg}` as never) : (district ?? "");
  };
}

/** Panel de un edificio: qué hay, qué hace falta y qué objetos pueden salir. */
export function PlacePanel({
  place,
  type,
  tally,
  groups,
  items,
  onClose,
}: {
  place: MapPlace;
  type: PlaceType;
  tally: PlaceTally;
  groups: LootGroup[];
  items: MapItem[];
  onClose: () => void;
}) {
  const t = useTranslations("Map");
  const th = useTranslations("Heists");
  const locale = useLocale();
  const format = useFormatter();
  const districtName = useDistrictName();
  const Icon = PLACE_ICONS[type];
  const money = (v: number) => t("money", { value: format.number(v) });
  const description = locale === "es" ? (place.description_es ?? place.description_en) : place.description_en;

  const { lootRows, spotRows } = useMemo(() => {
    const rows = [...tally.byGroup]
      .map(([key, points]) => ({ group: groups.find((g) => g.key === key)!, points }))
      .filter((r) => r.group)
      .sort((a, b) => b.points - a.points);
    return {
      lootRows: rows
        .filter((r) => !SPOTS.has(r.group.key))
        .map((r) => {
          const matching = items
            .filter((i) => itemInGroup(i, r.group))
            .sort((a, b) => (b.fence_max ?? -1) - (a.fence_max ?? -1));
          return { ...r, cards: matching.slice(0, CARDS), more: Math.max(0, matching.length - CARDS) };
        }),
      spotRows: rows.filter((r) => SPOTS.has(r.group.key)),
    };
  }, [tally, groups, items]);

  const time = place.time_seconds;

  return (
    <aside
      aria-labelledby="place-title"
      className={cn(
        "hud-panel flex flex-col gap-5 p-5 [--panel-bg:oklch(0.12_0.004_250)]",
        // Móvil: hoja que sube desde abajo; escritorio: columna al lado del mapa
        "max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-50 max-lg:max-h-[72dvh] max-lg:overflow-y-auto max-lg:border-t-2 max-lg:border-t-primary max-lg:shadow-[0_-20px_60px_rgb(0_0_0/0.7)]",
        "lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="hud-label">
            {t(`types.${type}` as never)} · <span className="text-primary">{districtName(place.district)}</span>
          </p>
          <h2 id="place-title" className="mt-1 font-heading text-3xl leading-none font-black uppercase">
            {buildingName(place, locale)}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">{t("points", { count: tally.total })}</p>
        </div>
        <div className="grid size-12 shrink-0 place-items-center border border-primary/40 bg-primary/10 text-primary">
          <Icon className="size-6" aria-hidden />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-8 shrink-0 place-items-center border text-muted-foreground hover:border-primary hover:text-primary"
        >
          <XIcon className="size-4" aria-hidden />
          <span className="sr-only">{t("close")}</span>
        </button>
      </div>

      {description && <p className="text-sm text-foreground/85">{description}</p>}

      {/* Botín garantizado, tiempo y equipo */}
      <dl className="grid grid-cols-2 gap-3 border-y py-3">
        <div>
          <dt className="hud-label">{t("loot")}</dt>
          <dd className="mt-1 font-heading text-lg font-bold text-primary tabular-nums">
            {place.loot_min !== null && place.loot_max !== null
              ? place.loot_min === place.loot_max
                ? money(place.loot_min)
                : `${money(place.loot_min)} – ${money(place.loot_max)}`
              : t("pending")}
          </dd>
        </div>
        <div>
          <dt className="hud-label">{t("time")}</dt>
          <dd className="mt-1 flex items-center gap-1.5 font-heading text-lg font-bold tabular-nums">
            <ClockIcon className="size-4 text-muted-foreground" aria-hidden />
            {time === null
              ? t("pending")
              : t("duration", { m: Math.floor(time / 60), s: time % 60 })}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="hud-label">{t("gear")}</dt>
          <dd className="mt-1.5 flex flex-wrap gap-1.5">
            {place.gear.length === 0 ? (
              <span className="text-sm text-ok">{t("noGear")}</span>
            ) : (
              place.gear.map((g) => (
                <span key={g} className="inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs">
                  <WrenchIcon className="size-3 text-muted-foreground" aria-hidden />
                  {th(`gearLabels.${g}` as never)}
                </span>
              ))
            )}
          </dd>
        </div>
      </dl>

      {/* Qué puede salir */}
      {lootRows.length > 0 && (
        <section aria-labelledby="place-loot" className="flex flex-col gap-4">
          <div>
            <h3 id="place-loot" className="hud-label">
              {t("canFind")} · {lootRows.length}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">{t("canFindHint")}</p>
          </div>
          {lootRows.map(({ group, points, cards, more }) => {
            const GIcon = lootIcon(group.key);
            return (
              <div key={group.key} className="flex flex-col gap-2">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <GIcon className="size-4 text-primary" aria-hidden />
                  <span className="flex-1">{lootGroupName(group, locale)}</span>
                  <span className="font-mono text-xs text-muted-foreground">{t("pointsShort", { count: points })}</span>
                </p>
                {cards.length > 0 && (
                  <ul className="grid grid-cols-4 gap-1.5">
                    {cards.map((i) => {
                      const style = i.rarity ? RARITY_STYLE[i.rarity] : NO_RARITY;
                      return (
                        <li key={i.slug}>
                          <Link
                            href={`/items/${i.slug}`}
                            title={itemName(i, locale)}
                            className={cn(
                              "group flex aspect-square flex-col items-center justify-between overflow-hidden border-b-2 bg-black/30 p-1 transition-colors hover:bg-black/50",
                              style.border,
                            )}
                          >
                            <GameImage src={i.image_url} alt="" className="size-10 transition-transform group-hover:scale-110" />
                            <span className="line-clamp-1 w-full text-center text-[9px] leading-tight">{itemName(i, locale)}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {more > 0 && <p className="text-[11px] text-muted-foreground">{t("more", { count: more })}</p>}
              </div>
            );
          })}
        </section>
      )}

      {/* Cajas fuertes, muebles y puertas */}
      {spotRows.length > 0 && (
        <section aria-labelledby="place-spots" className="flex flex-col gap-2">
          <h3 id="place-spots" className="hud-label">
            {t("spots")}
          </h3>
          <ul className="grid grid-cols-3 gap-1.5">
            {spotRows.map(({ group, points }) => {
              const GIcon = lootIcon(group.key);
              return (
                <li key={group.key} className="flex flex-col items-center gap-1 border bg-black/20 p-2 text-center">
                  <GIcon className="size-5 text-primary" aria-hidden />
                  <span className="font-heading text-xl leading-none font-bold">{points}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{lootGroupName(group, locale)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Link
        href={{ pathname: "/heists", hash: place.slug }}
        className="hud-cut inline-flex w-fit items-center gap-2 bg-primary px-4 py-2 font-heading text-sm font-bold tracking-wider text-primary-foreground uppercase hover:bg-hazard"
      >
        {t("seeHeist")}
        <ArrowRightIcon className="size-4" aria-hidden />
      </Link>
    </aside>
  );
}

/** Lista de lugares por distrito (o, con un tipo de botín elegido, dónde hay más). */
export function PlaceList({
  places,
  tallies,
  filter,
  onPick,
}: {
  places: MapPlace[];
  tallies: Map<string, PlaceTally>;
  filter: LootGroup | null;
  onPick: (slug: string) => void;
}) {
  const t = useTranslations("Map");
  const locale = useLocale();
  const districtName = useDistrictName();

  const row = (p: MapPlace, n: number) => {
    const Icon = PLACE_ICONS[PLACES[p.slug].type];
    return (
      <li key={p.slug}>
        <button
          type="button"
          onClick={() => onPick(p.slug)}
          className="flex w-full items-center gap-3 border border-transparent px-2 py-1.5 text-left text-sm transition-colors hover:border-border hover:bg-muted/30"
        >
          <Icon className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{buildingName(p, locale)}</span>
          <span className="font-mono text-xs text-muted-foreground">{n}</span>
        </button>
      </li>
    );
  };

  if (filter) {
    const ranked = places
      .map((p) => ({ p, n: tallies.get(p.slug)?.byGroup.get(filter.key) ?? 0 }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n);
    return (
      <aside aria-labelledby="place-list" className="hud-panel flex flex-col gap-3 p-5 lg:sticky lg:top-24">
        <div>
          <p className="hud-label">{t("whereTitle")}</p>
          <h2 id="place-list" className="mt-1 flex items-center gap-2 font-heading text-2xl font-black uppercase">
            {createElement(lootIcon(filter.key), { className: "size-5 text-primary", "aria-hidden": true })}
            {lootGroupName(filter, locale)}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">{t("whereHint")}</p>
        </div>
        <ol className="flex flex-col">{ranked.map(({ p, n }) => row(p, n))}</ol>
      </aside>
    );
  }

  const districts = (Object.keys(DISTRICT_STYLE) as DistrictKey[]).filter((d) => places.some((p) => p.district === d));
  return (
    <aside aria-labelledby="place-list" className="hud-panel flex flex-col gap-4 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
      <div>
        <h2 id="place-list" className="font-heading text-2xl font-black uppercase">
          {t("places")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">{t("placesHint")}</p>
      </div>
      {districts.map((d) => (
        <div key={d} className="flex flex-col gap-1">
          <p className="hud-label" style={{ color: DISTRICT_STYLE[d].tone }}>
            {districtName(d)}
          </p>
          <ul className="flex flex-col">
            {places
              .filter((p) => p.district === d)
              .sort((a, b) => (tallies.get(b.slug)?.total ?? 0) - (tallies.get(a.slug)?.total ?? 0))
              .map((p) => row(p, tallies.get(p.slug)?.total ?? 0))}
          </ul>
        </div>
      ))}
    </aside>
  );
}

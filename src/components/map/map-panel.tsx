"use client";

import { useMemo } from "react";
import {
  ArrowRightIcon,
  CircleHelpIcon,
  ClockIcon,
  KeyRoundIcon,
  MapPinIcon,
  RefreshCwIcon,
  WrenchIcon,
  XIcon,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { GameImage } from "@/components/game/game-image";
import { NO_RARITY, RARITY_STYLE } from "@/components/items/item-style";
import { Link } from "@/i18n/navigation";
import { DISTRICT_STYLE, type DistrictKey, layerOfClass, layerOfKind } from "@/lib/map-layout";
import { localName, type MapData, type MapHeist, type MapItem, type MapPoi, type MapPoint } from "@/lib/types/map";
import { cn } from "@/lib/utils";
import { ClassIcon, KindIcon } from "./loot-style";
import type { Selection } from "./looty-bay-map";

type Props = {
  poi?: MapPoi;
  point?: MapPoint;
  data: MapData;
  itemById: Map<string, MapItem>;
  heist?: MapHeist;
  poiByHeist: Map<string, MapPoi>;
  onSelect: (s: Selection) => void;
  onFindItem: (gameId: string) => void;
  onClose: () => void;
};

/** Panel con la información de un lugar o de un punto de botín. */
export function MapPanel(props: Props) {
  const t = useTranslations("Map");
  return (
    <aside
      aria-live="polite"
      className={cn(
        "z-40 flex flex-col gap-5 overflow-y-auto border bg-[oklch(0.11_0.004_250)]/97 p-5 shadow-[0_20px_60px_rgb(0_0_0/0.6)] backdrop-blur",
        // Móvil: hoja que sube desde abajo; escritorio: columna a la derecha del mapa
        "max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:max-h-[55dvh] max-lg:border-t-2 max-lg:border-t-primary",
        "lg:absolute lg:top-3 lg:right-3 lg:bottom-3 lg:w-[23rem]",
      )}
    >
      <button
        type="button"
        onClick={props.onClose}
        className="absolute top-3 right-3 grid size-8 place-items-center border bg-background/60 text-muted-foreground hover:border-primary hover:text-primary"
      >
        <XIcon className="size-4" aria-hidden />
        <span className="sr-only">{t("close")}</span>
      </button>
      {props.poi ? <PoiDetails {...props} poi={props.poi} /> : props.point ? <PointDetails {...props} point={props.point} /> : null}
    </aside>
  );
}

function useDistrict() {
  const t = useTranslations("Map");
  return (d: string | null) => {
    const s = DISTRICT_STYLE[d as DistrictKey];
    return s ? t(`districts.${s.msg}` as never) : (d ?? "");
  };
}

/** Tarjeta de un objeto del catálogo (imagen, nombre y color de rareza). */
function ItemTile({ id, itemById, note, onFind }: { id: string; itemById: Map<string, MapItem>; note?: string; onFind?: () => void }) {
  const locale = useLocale();
  const t = useTranslations("Map");
  const item = itemById.get(id);
  const style = item?.rarity ? RARITY_STYLE[item.rarity] : NO_RARITY;
  const name = item ? localName(item, locale) : id;
  const body = (
    <>
      <GameImage src={item?.image_url ?? null} alt="" className="size-11 transition-transform group-hover:scale-110" />
      <span className="line-clamp-2 w-full text-center text-[10px] leading-tight">{name}</span>
      {note && <span className="font-mono text-[9px] text-primary">{note}</span>}
    </>
  );
  return (
    <li className="relative">
      {item ? (
        <Link
          href={`/items/${item.slug}`}
          title={name}
          className={cn("group flex h-full flex-col items-center gap-1 border-b-2 bg-black/30 p-1.5 hover:bg-black/50", style.border)}
        >
          {body}
        </Link>
      ) : (
        <div className={cn("flex h-full flex-col items-center gap-1 border-b-2 bg-black/30 p-1.5", style.border)}>{body}</div>
      )}
      {onFind && (
        <button
          type="button"
          onClick={onFind}
          title={t("findOnMap")}
          className="absolute top-0.5 right-0.5 grid size-5 place-items-center bg-background/80 text-muted-foreground hover:text-primary"
        >
          <MapPinIcon className="size-3" aria-hidden />
          <span className="sr-only">{t("findOnMap")}</span>
        </button>
      )}
    </li>
  );
}

function PoiDetails({ poi, data, itemById, heist, onFindItem }: Props & { poi: MapPoi }) {
  const t = useTranslations("Map");
  const th = useTranslations("Heists");
  const locale = useLocale();
  const format = useFormatter();
  const district = useDistrict();
  const layer = layerOfKind.get(poi.kind);
  const es = locale === "es";
  const description = es ? (poi.description_es ?? poi.description_en) : poi.description_en;
  const job = es ? (poi.special_job_es ?? poi.special_job_en) : poi.special_job_en;
  const money = (v: number) => t("money", { value: format.number(v) });

  // Puntos de botín dentro del edificio, por tipo
  const inside = useMemo(() => {
    if (!poi.heist_slug) return [];
    const by = new Map<string, MapPoint[]>();
    for (const p of data.points) {
      if (p.heist_slug !== poi.heist_slug) continue;
      by.set(p.cls, [...(by.get(p.cls) ?? []), p]);
    }
    return [...by].sort((a, b) => b[1].length - a[1].length);
  }, [data.points, poi.heist_slug]);
  const onMap = useMemo(() => new Set(data.points.flatMap((p) => p.loot.map((l) => l.item).filter(Boolean))), [data.points]);
  const insideTotal = inside.reduce((s, [, ps]) => s + ps.length, 0);

  return (
    <>
      <div className="flex items-start gap-3 pr-9">
        <div
          className="grid size-12 shrink-0 place-items-center border-2 bg-black/30"
          style={{ borderColor: layer?.color ?? "var(--primary)" }}
        >
          <KindIcon kind={poi.kind} className="size-6" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="hud-label">
            {t(`kinds.${poi.kind}` as never)}
            {poi.district && (
              <>
                {" · "}
                <span className="text-primary">{district(poi.district)}</span>
              </>
            )}
          </p>
          <h2 className="mt-1 font-heading text-2xl leading-none font-black uppercase">{localName(poi, locale)}</h2>
          {!poi.confirmed && (
            <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-hazard">
              <CircleHelpIcon className="size-3" aria-hidden />
              {t("unconfirmed")}
            </p>
          )}
        </div>
      </div>

      {description && <p className="text-sm text-foreground/85">{description}</p>}
      {job && (
        <p className="border-l-2 border-primary pl-3 text-sm">
          <span className="hud-label block">{t("specialJob")}</span>
          {job}
        </p>
      )}

      {heist && (
        <dl className="grid grid-cols-2 gap-3 border-y py-3">
          <div>
            <dt className="hud-label">{t("loot")}</dt>
            <dd className="mt-1 font-heading text-base font-bold text-primary tabular-nums">
              {heist.loot_min !== null && heist.loot_max !== null
                ? heist.loot_min === heist.loot_max
                  ? money(heist.loot_min)
                  : `${money(heist.loot_min)} – ${money(heist.loot_max)}`
                : t("pending")}
            </dd>
          </div>
          <div>
            <dt className="hud-label">{t("time")}</dt>
            <dd className="mt-1 flex items-center gap-1.5 font-heading text-base font-bold tabular-nums">
              <ClockIcon className="size-4 text-muted-foreground" aria-hidden />
              {heist.time_seconds === null
                ? t("pending")
                : t("duration", { m: Math.floor(heist.time_seconds / 60), s: heist.time_seconds % 60 })}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="hud-label">{t("gear")}</dt>
            <dd className="mt-1.5 flex flex-wrap gap-1.5">
              {heist.gear.length === 0 ? (
                <span className="text-sm text-ok">{t("noGear")}</span>
              ) : (
                heist.gear.map((g) => (
                  <span key={g} className="inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs">
                    <WrenchIcon className="size-3 text-muted-foreground" aria-hidden />
                    {th(`gearLabels.${g}` as never)}
                  </span>
                ))
              )}
            </dd>
          </div>
        </dl>
      )}

      {poi.loot.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="hud-label">
            {t("canFind")} · {poi.loot.length}
          </h3>
          <ul className="grid grid-cols-4 gap-1.5">
            {poi.loot.map((id) => (
              <ItemTile key={id} id={id} itemById={itemById} onFind={onMap.has(id) ? () => onFindItem(id) : undefined} />
            ))}
          </ul>
        </section>
      )}

      {inside.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="hud-label">
            {t("insideTitle")} · {insideTotal}
          </h3>
          <p className="text-xs text-muted-foreground">{t("insideHint")}</p>
          <ul className="grid grid-cols-2 gap-1.5">
            {inside.map(([cls, pts]) => {
              return (
                <li key={cls} className="flex items-center gap-2 border bg-black/20 px-2 py-1.5 text-xs">
                  <ClassIcon cls={cls} className="size-4 shrink-0" style={{ color: layerOfClass.get(cls)?.color }} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{t(`classes.${cls}` as never)}</span>
                  <span className="font-mono">{pts.length}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {poi.keys.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="hud-label">{t("keysTitle")}</h3>
          {poi.keys.map((k) => {
            const note = es ? (k.note_es ?? k.note_en) : k.note_en;
            const behind = [
              { n: k.safes, label: t("behind.safes", { count: k.safes }) },
              { n: k.cabinets, label: t("behind.cabinets", { count: k.cabinets }) },
              { n: k.boxes, label: t("behind.boxes", { count: k.boxes }) },
              { n: k.computers, label: t("behind.computers", { count: k.computers }) },
            ].filter((b) => b.n > 0);
            return (
              <div key={k.name_en} className="flex flex-col gap-2 border border-l-2 border-l-primary bg-black/20 p-3">
                <div className="flex items-center gap-2">
                  <GameImage src={itemById.get(k.item)?.image_url ?? null} alt="" className="size-8" fallback={<KeyRoundIcon className="size-5 text-primary" aria-hidden />} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{es ? k.name_es : k.name_en}</p>
                    <p className="text-[11px] text-muted-foreground">{t(`opens.${k.opens}` as never)}</p>
                  </div>
                </div>
                {behind.length > 0 && (
                  <p className="text-xs">
                    <span className="text-muted-foreground">{t("behindDoor")} </span>
                    {behind.map((b) => b.label).join(" · ")}
                  </p>
                )}
                {(k.mini_drills > 0 || k.usb > 0) && (
                  <p className="flex flex-wrap gap-1.5 text-[11px]">
                    {k.mini_drills > 0 && <span className="border px-1.5 py-0.5">{t("needMiniDrills", { count: k.mini_drills })}</span>}
                    {k.usb > 0 && <span className="border px-1.5 py-0.5">{t("needUsb", { count: k.usb })}</span>}
                  </p>
                )}
                {k.inside.length > 0 && (
                  <ul className="grid grid-cols-4 gap-1.5">
                    {k.inside.map((id) => (
                      <ItemTile key={id} id={id} itemById={itemById} />
                    ))}
                  </ul>
                )}
                {note && <p className="text-[11px] text-muted-foreground">{note}</p>}
              </div>
            );
          })}
        </section>
      )}

      {poi.refills.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="hud-label flex items-center gap-1.5">
            <RefreshCwIcon className="size-3" aria-hidden />
            {t("refillsTitle")}
          </h3>
          <p className="text-xs text-muted-foreground">{t("refillsHint")}</p>
          <ul className="flex flex-col gap-1">
            {poi.refills.map((r) => {
              const it = itemById.get(r.item);
              return (
                <li key={r.item} className="flex items-center gap-2 border bg-black/20 px-2 py-1 text-sm">
                  <GameImage src={it?.image_url ?? null} alt="" className="size-7" />
                  <span className="min-w-0 flex-1 truncate">{it ? localName(it, locale) : r.item}</span>
                  <span className="font-mono text-xs text-primary">+{r.points}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {poi.activities.map((a) => (
        <section key={a.title_en} className="flex flex-col gap-2">
          <h3 className="hud-label">{es ? a.title_es : a.title_en}</h3>
          <div className="flex items-center gap-2 text-xs">
            {a.need.map((id) => (
              <span key={id} className="flex items-center gap-1 border px-1.5 py-0.5">
                <GameImage src={itemById.get(id)?.image_url ?? null} alt="" className="size-5" />
                {itemById.get(id) ? localName(itemById.get(id)!, locale) : id}
              </span>
            ))}
            {a.get && (
              <>
                <ArrowRightIcon className="size-3.5 text-muted-foreground" aria-hidden />
                <span className="flex items-center gap-1 border border-primary/50 px-1.5 py-0.5 text-primary">
                  <GameImage src={itemById.get(a.get)?.image_url ?? null} alt="" className="size-5" />
                  {itemById.get(a.get) ? localName(itemById.get(a.get)!, locale) : a.get}
                </span>
              </>
            )}
          </div>
          <ol className="flex flex-col gap-1.5">
            {a.steps.map((s, i) => (
              <li key={s.title_en} className="flex gap-2 text-xs">
                <span className="grid size-5 shrink-0 place-items-center bg-primary font-mono text-[10px] font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <span>
                  <strong className="font-semibold">{es ? s.title_es : s.title_en}.</strong>{" "}
                  <span className="text-muted-foreground">{es ? s.text_es : s.text_en}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}

      {poi.heist_slug && (
        <Link
          href={{ pathname: "/heists", hash: poi.heist_slug }}
          className="hud-cut inline-flex w-fit items-center gap-2 bg-primary px-4 py-2 font-heading text-sm font-bold tracking-wider text-primary-foreground uppercase hover:bg-hazard"
        >
          {t("seeHeist")}
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      )}
      {!poi.heist_slug && poi.layer === "sell" && <p className="text-xs text-muted-foreground">{t("sellHint")}</p>}
    </>
  );
}

function PointDetails({ point, itemById, poiByHeist, onSelect, onFindItem }: Props & { point: MapPoint }) {
  const t = useTranslations("Map");
  const locale = useLocale();
  const district = useDistrict();
  const color = layerOfClass.get(point.cls)?.color;
  const building = point.heist_slug ? poiByHeist.get(point.heist_slug) : undefined;

  return (
    <>
      <div className="flex items-start gap-3 pr-9">
        <div className="grid size-12 shrink-0 place-items-center border-2 bg-black/30" style={{ borderColor: color }}>
          <ClassIcon cls={point.cls} className="size-6" style={{ color }} aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="hud-label">{t(`classes.${point.cls}` as never)}</p>
          <h2 className="mt-1 font-heading text-2xl leading-none font-black uppercase">{localName(point, locale)}</h2>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {building ? (
              <button type="button" onClick={() => onSelect({ type: "poi", id: building.id })} className="text-primary hover:underline">
                {localName(building, locale)}
              </button>
            ) : (
              t("street")
            )}
            {" · "}
            {district(point.district)}
          </p>
        </div>
      </div>

      {point.loot.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="hud-label">{t("dropsHere")}</h3>
          <ul className="flex flex-col gap-1.5">
            {point.loot.map((l, i) => {
              const it = l.item ? itemById.get(l.item) : undefined;
              const style = it?.rarity ? RARITY_STYLE[it.rarity] : NO_RARITY;
              const name = it ? localName(it, locale) : (locale === "es" ? l.name_es : null) || l.name_en;
              const qty = l.min === l.max ? `×${l.min}` : `×${l.min}–${l.max}`;
              const row = (
                <>
                  <GameImage src={it?.image_url ?? null} alt="" className="size-10 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-sm font-semibold", style.text)}>{name}</span>
                    {l.steps_min !== null && (
                      <span className="block text-[11px] text-muted-foreground">
                        {t("steps", {
                          steps: l.steps_min === l.steps_max ? String(l.steps_min) : `${l.steps_min}–${l.steps_max}`,
                        })}
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-sm text-primary">{qty}</span>
                </>
              );
              return (
                <li key={`${l.item}-${i}`} className="flex items-center gap-2 border bg-black/20 p-1.5">
                  {it ? (
                    <Link href={`/items/${it.slug}`} className="flex min-w-0 flex-1 items-center gap-2 hover:text-primary">
                      {row}
                    </Link>
                  ) : (
                    <span className="flex min-w-0 flex-1 items-center gap-2">{row}</span>
                  )}
                  {it && (
                    <button
                      type="button"
                      onClick={() => onFindItem(it.game_id)}
                      title={t("findOnMap")}
                      className="grid size-7 shrink-0 place-items-center border text-muted-foreground hover:text-primary"
                    >
                      <MapPinIcon className="size-3.5" aria-hidden />
                      <span className="sr-only">{t("findOnMap")}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">{t(`classHints.${point.cls}` as never)}</p>
      )}
    </>
  );
}

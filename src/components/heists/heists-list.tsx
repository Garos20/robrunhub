"use client";

import { useMemo, useState, type ComponentType } from "react";
import {
  BedDoubleIcon,
  CoffeeIcon,
  CpuIcon,
  CreditCardIcon,
  CrosshairIcon,
  DrillIcon,
  FrameIcon,
  FuelIcon,
  GemIcon,
  HouseIcon,
  IdCardIcon,
  KeyIcon,
  KeyRoundIcon,
  LandmarkIcon,
  MartiniIcon,
  PillIcon,
  RadioTowerIcon,
  ScissorsIcon,
  SirenIcon,
  StoreIcon,
  TriangleAlertIcon,
  type LucideProps,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { PendingValue } from "@/components/game/pending-value";
import { heistTier, HEIST_TIERS, localized, type Gear, type Heist, type HeistTier } from "@/lib/types/game";
import { cn } from "@/lib/utils";

type Icon = ComponentType<LucideProps>;

export const TIER_STYLE: Record<HeistTier, { text: string }> = {
  none: { text: "text-ok" },
  mini_drill: { text: "text-primary" },
  drill: { text: "text-danger" },
};

export const GEAR_ICONS: Record<Gear, Icon> = {
  id_card: IdCardIcon,
  drill: DrillIcon,
  mini_drill: DrillIcon,
  keycard: CreditCardIcon,
  room_key: KeyIcon,
  safe_key: KeyRoundIcon,
  glass_cutter: ScissorsIcon,
  jammer: RadioTowerIcon,
};

// Icono según el tipo de sitio (se deduce del identificador del robo).
export const PLACE_ICONS: Record<string, Icon> = Object.fromEntries([
  ["bank", LandmarkIcon],
  ["police", SirenIcon],
  ["jewelry", GemIcon],
  ["cafe", CoffeeIcon],
  ["hotel", BedDoubleIcon],
  ["gallery", FrameIcon],
  ["gas", FuelIcon],
  ["pharmacy", PillIcon],
  ["gun", CrosshairIcon],
  ["electronics", CpuIcon],
  ["club", MartiniIcon],
  ["cottage", HouseIcon],
  ["mansion", HouseIcon],
] as [string, Icon][]);
export const placeKey = (slug: string) => Object.keys(PLACE_ICONS).find((k) => slug.includes(k));


export function Duration({ seconds }: { seconds: number }) {
  const format = useFormatter();
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return (
    <span className="tabular-nums">
      {m > 0 && `${format.number(m)} min `}
      {(s > 0 || m === 0) && `${format.number(s)} s`}
    </span>
  );
}

/** Barra de botín en escala logarítmica: de lo que paga el robo más pequeño al más grande. */
function LootBar({ min, max, scale }: { min: number | null; max: number | null; scale: { lo: number; hi: number } }) {
  if (max === null) return <span className="h-px bg-white/10" />;
  const pos = (v: number) => ((Math.log10(Math.max(v, scale.lo)) - Math.log10(scale.lo)) / (Math.log10(scale.hi) - Math.log10(scale.lo))) * 100;
  const left = pos(min ?? max);
  const width = Math.max(1.5, pos(max) - left);
  return (
    <span aria-hidden className="relative block h-px bg-white/15">
      <span className="absolute -top-[2px] h-[5px] bg-primary/90" style={{ left: `${left.toFixed(2)}%`, width: `${width.toFixed(2)}%` }} />
    </span>
  );
}

function HeistRow({ heist, index, scale }: { heist: Heist; index: number; scale: { lo: number; hi: number } }) {
  const t = useTranslations("Heists");
  const format = useFormatter();
  const locale = useLocale();
  const { name } = localized(heist, locale);
  const notes = locale === "es" ? (heist.notes_es ?? heist.notes_en) : (heist.notes_en ?? heist.notes_es);
  const Place = PLACE_ICONS[placeKey(heist.slug) ?? ""] ?? StoreIcon;
  const { loot_min: min, loot_max: max } = heist;
  const short = (v: number) => format.number(v, { notation: v >= 100_000 ? "compact" : "standard", maximumFractionDigits: 2 });

  return (
    <li
      id={heist.slug}
      className="group grid scroll-mt-28 grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 border-b py-5 transition-colors target:bg-primary/5 hover:bg-white/[0.02] lg:grid-cols-[2.5rem_minmax(0,1.6fr)_9rem_6rem_minmax(0,1fr)_11rem] lg:gap-x-8"
    >
      <span className="font-mono text-xs text-muted-foreground">{String(index).padStart(2, "0")}</span>
      <div className="min-w-0">
        <p className="flex items-start gap-3">
          <Place className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="font-display text-2xl leading-[0.95] font-bold uppercase md:text-3xl">{name}</span>
        </p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {heist.gear.length === 0 ? (
            <span className="eyebrow text-[0.62rem] text-ok">{t("noGearNeeded")}</span>
          ) : (
            heist.gear.map((g) => {
              const GearIcon = GEAR_ICONS[g];
              return (
                <span key={g} className="eyebrow inline-flex items-center gap-1.5 text-[0.62rem]">
                  <GearIcon className="size-3" aria-hidden />
                  {t(`gearLabels.${g}`)}
                </span>
              );
            })
          )}
        </p>
        {notes && (
          <p className="mt-2 flex gap-2 text-xs text-muted-foreground">
            <TriangleAlertIcon className="mt-px size-3.5 shrink-0 text-primary" aria-hidden />
            <span>
              <span className="text-primary">{t("disputed")}:</span> {notes}
            </span>
          </p>
        )}
      </div>
      <span className="eyebrow hidden lg:block">{heist.district}</span>
      <span className="hidden font-mono text-sm text-muted-foreground lg:block">
        {heist.time_seconds !== null ? <Duration seconds={heist.time_seconds} /> : <PendingValue />}
        {heist.gear.includes("drill") && <span className="block text-[10px]">{t("plusDrill")}</span>}
      </span>
      <span className="col-span-3 col-start-2 lg:col-span-1 lg:col-start-auto">
        <LootBar min={min} max={max} scale={scale} />
        <span className="mt-2 flex justify-between font-mono text-[11px] text-muted-foreground lg:hidden">
          <span>
            {heist.district}
            {heist.time_seconds !== null && (
              <>
                {" · "}
                <Duration seconds={heist.time_seconds} />
              </>
            )}
          </span>
        </span>
      </span>
      <span className="col-start-3 row-start-1 text-right font-mono text-sm tabular-nums md:text-base lg:col-start-auto lg:row-start-auto">
        {min === null && max === null ? (
          <PendingValue />
        ) : min !== null && max !== null && min !== max ? (
          <>
            {short(min)} <span className="text-muted-foreground">–</span> {short(max)} <span className="text-primary">$</span>
          </>
        ) : (
          <>
            {short((min ?? max)!)} <span className="text-primary">$</span>
          </>
        )}
      </span>
    </li>
  );
}

export function HeistsList({ heists }: { heists: Heist[] }) {
  const t = useTranslations("Heists");
  const [district, setDistrict] = useState<string>("all");

  const districts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const h of heists) if (h.district) counts.set(h.district, (counts.get(h.district) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [heists]);

  const byTier = HEIST_TIERS.map((tier) => ({
    tier,
    items: heists
      .filter((h) => heistTier(h) === tier && (district === "all" || h.district === district))
      .sort((a, b) => (b.loot_max ?? -1) - (a.loot_max ?? -1)),
  })).filter((g) => g.items.length > 0);

  // Escala común de la barra de botín (todos los robos, para poder compararlos)
  const scale = useMemo(() => {
    const values = heists.flatMap((h) => [h.loot_min, h.loot_max]).filter((v): v is number => v !== null && v > 0);
    return values.length > 1 ? { lo: Math.min(...values), hi: Math.max(...values) } : { lo: 100, hi: 1_000_000 };
  }, [heists]);
  const format = useFormatter();
  let index = 0;

  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-col gap-3 border-b md:flex-row md:items-end md:justify-between">
        <div role="group" aria-label={t("district")} className="-mx-4 flex gap-8 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {[["all", heists.length] as const, ...districts].map(([d, count]) => (
            <button
              key={d}
              type="button"
              aria-pressed={district === d}
              onClick={() => setDistrict(d)}
              className={cn(
                "-mb-px shrink-0 border-b-2 pb-3 font-heading text-xl font-semibold tracking-wide uppercase transition-colors",
                district === d ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {d === "all" ? t("allDistricts") : d}
              <sup className="ml-1 font-mono text-[10px] font-normal text-muted-foreground">{count}</sup>
            </button>
          ))}
        </div>
        <p className="pb-3 font-mono text-[11px] text-muted-foreground">
          {t("scale", { min: `${format.number(scale.lo)} $`, max: `${format.number(scale.hi, { notation: "compact" })} $` })}
        </p>
      </div>

      {byTier.map(({ tier, items }) => {
        const style = TIER_STYLE[tier];
        const step = HEIST_TIERS.indexOf(tier) + 1;
        return (
          <section key={tier} aria-labelledby={`tier-${tier}`}>
            <div className="mb-2 flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <span className={cn("eyebrow", style.text)}>{t("level", { step })}</span>
              <h2 id={`tier-${tier}`} className="voice text-4xl text-foreground md:text-5xl">
                {t(`tiers.${tier}`)}
              </h2>
              <span className="font-mono text-xs text-muted-foreground">{t("count", { count: items.length })}</span>
              <p className="w-full text-sm text-muted-foreground md:ml-auto md:w-auto">{t(`tierHints.${tier}`)}</p>
            </div>
            <ul className="border-t">
              {items.map((h) => (
                <HeistRow key={h.id} heist={h} index={++index} scale={scale} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

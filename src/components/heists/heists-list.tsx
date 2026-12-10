"use client";

import { useMemo, useState, type ComponentType } from "react";
import {
  BedDoubleIcon,
  ClockIcon,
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
  MapPinIcon,
  MartiniIcon,
  PillIcon,
  RadioTowerIcon,
  ScissorsIcon,
  ShoppingBagIcon,
  SirenIcon,
  StoreIcon,
  TriangleAlertIcon,
  WrenchIcon,
  type LucideProps,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { PendingValue } from "@/components/game/pending-value";
import { heistTier, HEIST_TIERS, localized, type Gear, type Heist, type HeistTier } from "@/lib/types/game";
import { cn } from "@/lib/utils";

type Icon = ComponentType<LucideProps>;

const TIER_STYLE: Record<HeistTier, { text: string; bg: string; ring: string; Icon: Icon }> = {
  none: { text: "text-emerald-400", bg: "bg-emerald-400/10", ring: "border-emerald-400/30", Icon: ShoppingBagIcon },
  mini_drill: { text: "text-primary", bg: "bg-primary/10", ring: "border-primary/30", Icon: WrenchIcon },
  drill: { text: "text-destructive", bg: "bg-destructive/10", ring: "border-destructive/30", Icon: DrillIcon },
};

const GEAR_ICONS: Record<Gear, Icon> = {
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
const PLACE_ICONS: Record<string, Icon> = Object.fromEntries([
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
const placeKey = (slug: string) => Object.keys(PLACE_ICONS).find((k) => slug.includes(k));

// Nivel de botín de 1 a 5 (escala aproximadamente logarítmica: de cientos a millones).
const LOOT_STEPS = [2_000, 6_000, 20_000, 200_000];
const lootLevel = (max: number) => 1 + LOOT_STEPS.filter((s) => max >= s).length;

function Duration({ seconds }: { seconds: number }) {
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

function LootMeter({ max }: { max: number }) {
  const t = useTranslations("Heists");
  const level = lootLevel(max);
  return (
    <span className="flex items-end gap-0.5" role="img" aria-label={t("lootLevel", { level })} title={t("lootLevel", { level })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={cn("w-1.5 rounded-sm", i <= level ? "bg-primary" : "bg-muted")}
          style={{ height: `${6 + i * 3}px` }}
        />
      ))}
    </span>
  );
}


function HeistCard({ heist, tier }: { heist: Heist; tier: HeistTier }) {
  const t = useTranslations("Heists");
  const tw = useTranslations("Weapons");
  const format = useFormatter();
  const money = (value: number) => tw("units.research_cost", { value: format.number(value) });
  const locale = useLocale();
  const { name } = localized(heist, locale);
  const notes = locale === "es" ? (heist.notes_es ?? heist.notes_en) : (heist.notes_en ?? heist.notes_es);
  const Place = PLACE_ICONS[placeKey(heist.slug) ?? ""] ?? StoreIcon;
  const style = TIER_STYLE[tier];
  const { loot_min: min, loot_max: max } = heist;

  return (
    <li id={heist.slug} className="group flex scroll-mt-28 flex-col gap-4 hud-panel p-4 transition-colors hover:border-primary/40 target:border-primary">
      <div className="flex items-start gap-3">
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl border", style.bg, style.ring)}>
          <Place className={cn("size-5", style.text)} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-lg leading-tight tracking-wide uppercase">{name}</p>
          {heist.district && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
              <MapPinIcon className="size-3" aria-hidden />
              {heist.district}
            </p>
          )}
        </div>
        {max !== null && <LootMeter max={max} />}
      </div>

      <div className="flex items-end justify-between gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-[0.7rem] tracking-wide text-muted-foreground uppercase">{t("loot")}</p>
          <p className="truncate text-xl font-bold text-primary tabular-nums">
            {min === null && max === null ? (
              <PendingValue />
            ) : min !== null && max !== null && min !== max ? (
              <>
                {money(min)}
                <span className="text-muted-foreground"> – </span>
                {money(max)}
              </>
            ) : (
              money((min ?? max)!)
            )}
          </p>
        </div>
        {heist.time_seconds !== null && (
          <div className="shrink-0 text-right">
            <p className="text-[0.7rem] tracking-wide text-muted-foreground uppercase">{t("time")}</p>
            <p className="inline-flex items-center gap-1 text-sm font-medium">
              <ClockIcon className="size-3.5 text-muted-foreground" aria-hidden />
              <Duration seconds={heist.time_seconds} />
            </p>
            {heist.gear.includes("drill") && <p className="text-[0.7rem] text-muted-foreground">{t("plusDrill")}</p>}
          </div>
        )}
      </div>

      {notes && (
        <p className="flex gap-2 rounded-xl border border-primary/30 bg-primary/10 p-2.5 text-xs">
          <TriangleAlertIcon className="mt-px size-3.5 shrink-0 text-primary" aria-hidden />
          <span>
            <strong className="font-semibold">{t("disputed")}:</strong> {notes}
          </span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-1.5">
        {heist.gear.length === 0 ? (
          <span className="inline-flex items-center gap-1.5 font-heading font-semibold tracking-wider uppercase bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-400">
            {t("noGearNeeded")}
          </span>
        ) : (
          heist.gear.map((g) => {
            const GearIcon = GEAR_ICONS[g];
            return (
              <span key={g} className="inline-flex items-center gap-1.5 font-heading font-semibold tracking-wider uppercase border px-2.5 py-1 text-xs">
                <GearIcon className="size-3.5 text-muted-foreground" aria-hidden />
                {t(`gearLabels.${g}`)}
              </span>
            );
          })
        )}
      </div>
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

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("district")}>
        <MapPinIcon className="size-4 text-muted-foreground" aria-hidden />
        {[["all", heists.length] as const, ...districts].map(([d, count]) => (
          <button
            key={d}
            type="button"
            aria-pressed={district === d}
            onClick={() => setDistrict(d)}
            className={cn(
              "inline-flex items-center gap-1.5 font-heading font-semibold tracking-wider uppercase border px-3 py-1 text-sm transition-colors",
              district === d
                ? "border-primary bg-primary text-primary-foreground"
                : "text-muted-foreground hover:border-primary/50 hover:text-foreground",
            )}
          >
            {d === "all" ? t("allDistricts") : d}
            <span className={cn("text-xs", district === d ? "opacity-70" : "opacity-60")}>{count}</span>
          </button>
        ))}
      </div>

      {byTier.map(({ tier, items }) => {
        const style = TIER_STYLE[tier];
        const step = HEIST_TIERS.indexOf(tier) + 1;
        return (
          <section key={tier} aria-labelledby={`tier-${tier}`} className="flex flex-col gap-4">
            <div className={cn("flex items-center gap-4 rounded-2xl border p-4", style.bg, style.ring)}>
              <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl bg-background/60", style.text)}>
                <style.Icon className="size-6" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className={cn("text-xs font-semibold tracking-widest uppercase", style.text)}>
                  {t("level", { step })}
                </p>
                <h2 id={`tier-${tier}`} className="text-xl font-semibold uppercase">
                  {t(`tiers.${tier}`)}{" "}
                  <span className="font-sans text-sm font-normal tracking-normal text-muted-foreground normal-case">
                    · {t("count", { count: items.length })}
                  </span>
                </h2>
                <p className="text-sm text-muted-foreground">{t(`tierHints.${tier}`)}</p>
              </div>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((h) => (
                <HeistCard key={h.id} heist={h} tier={tier} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

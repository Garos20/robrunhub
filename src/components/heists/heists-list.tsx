import { ClockIcon, MapPinIcon, TriangleAlertIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { PendingValue } from "@/components/game/pending-value";
import { heistTier, HEIST_TIERS, localized, type Heist } from "@/lib/types/game";
import { cn } from "@/lib/utils";

const TIER_STYLE = {
  none: "text-emerald-400",
  mini_drill: "text-primary",
  drill: "text-destructive",
} as const;

function Duration({ seconds }: { seconds: number }) {
  const format = useFormatter();
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  // Formato compacto: «6 s», «2 min 8 s»
  return (
    <span className="tabular-nums">
      {m > 0 && `${format.number(m)} min `}
      {(s > 0 || m === 0) && `${format.number(s)} s`}
    </span>
  );
}

function Loot({ heist }: { heist: Heist }) {
  const format = useFormatter();
  const t = useTranslations("Weapons");
  const money = (v: number) => t("units.research_cost", { value: format.number(v) });
  const { loot_min: min, loot_max: max } = heist;
  if (min === null && max === null) return <PendingValue />;
  if (min !== null && max !== null && min !== max) {
    return (
      <span className="tabular-nums">
        {money(min)} – {money(max)}
      </span>
    );
  }
  return <span className="tabular-nums">{money((min ?? max)!)}</span>;
}

function HeistCard({ heist }: { heist: Heist }) {
  const t = useTranslations("Heists");
  const locale = useLocale();
  const { name } = localized(heist, locale);
  const notes = locale === "es" ? heist.notes_es ?? heist.notes_en : heist.notes_en ?? heist.notes_es;

  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-heading text-lg leading-tight tracking-wide uppercase">{name}</p>
          {heist.district && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
              <MapPinIcon className="size-3" aria-hidden />
              {heist.district}
            </p>
          )}
        </div>
        {heist.time_seconds !== null && (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground" title={t("time")}>
            <ClockIcon className="size-3.5" aria-hidden />
            <Duration seconds={heist.time_seconds} />
            {heist.gear.includes("drill") && <span>{t("plusDrill")}</span>}
          </span>
        )}
      </div>

      <div>
        <p className="text-xs text-muted-foreground">{t("loot")}</p>
        <p className="text-lg font-semibold">
          <Loot heist={heist} />
        </p>
      </div>

      {notes && (
        <p className="flex gap-2 rounded-lg border border-primary/30 bg-primary/10 p-2 text-xs">
          <TriangleAlertIcon className="mt-px size-3.5 shrink-0 text-primary" aria-hidden />
          <span>
            <strong className="font-semibold">{t("disputed")}:</strong> {notes}
          </span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t pt-3">
        <span className="text-xs text-muted-foreground">{t("gear")}:</span>
        {heist.gear.length === 0 ? (
          <span className="text-xs">{t("noGear")}</span>
        ) : (
          heist.gear.map((g) => (
            <span key={g} className="rounded-full border px-2 py-0.5 text-xs">
              {t(`gearLabels.${g}`)}
            </span>
          ))
        )}
      </div>
    </li>
  );
}

export function HeistsList({ heists }: { heists: Heist[] }) {
  const t = useTranslations("Heists");
  const byTier = HEIST_TIERS.map((tier) => ({
    tier,
    items: heists
      .filter((h) => heistTier(h) === tier)
      .sort((a, b) => (b.loot_max ?? -1) - (a.loot_max ?? -1)),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-10">
      {byTier.map(({ tier, items }, i) => (
        <section key={tier} aria-labelledby={`tier-${tier}`} className="flex flex-col gap-3">
          <div>
            <h2 id={`tier-${tier}`} className="flex items-baseline gap-3 text-xl font-semibold uppercase">
              <span className={cn("font-heading text-3xl", TIER_STYLE[tier])}>{i + 1}</span>
              {t(`tiers.${tier}`)}
              <span className="font-sans text-sm font-normal tracking-normal text-muted-foreground normal-case">
                {t("count", { count: items.length })}
              </span>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t(`tierHints.${tier}`)}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((h) => (
              <HeistCard key={h.id} heist={h} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

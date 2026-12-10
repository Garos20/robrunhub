import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowLeftIcon, ArrowRightIcon, CoinsIcon, FlaskConicalIcon, MapPinIcon, PackageIcon, ScaleIcon, ShoppingCartIcon, SparklesIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { ApproxBadge } from "@/components/game/approx-value";
import { PendingValue } from "@/components/game/pending-value";
import { StatBar } from "@/components/game/stat-bar";
import { StatValue } from "@/components/game/stat-value";
import { Button } from "@/components/ui/button";
import { WeaponIcon } from "@/components/weapons/weapon-icon";
import { GameImage } from "@/components/game/game-image";
import { getWeaponItems } from "@/lib/data/items";
import type { Item } from "@/lib/types/items";
import { Link } from "@/i18n/navigation";
import { getWeapon, getWeapons } from "@/lib/data/game";
import { GAME_DATA_VERSION } from "@/lib/game-version";
import { comparableStat, localized, markStat, sortedMarks, statMaxima, type MarkStat } from "@/lib/types/game";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[locale]/weapons/[slug]">;

const MAIN_STATS: MarkStat[] = ["dps", "damage", "headshot_damage", "rpm", "magazine", "range_m"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [locale, result] = await Promise.all([getLocale(), getWeapon(slug)]);
  if (!result.ok || !result.data) return {};
  const { description } = localized(result.data, locale);
  return { title: result.data.name_en, description: description ?? undefined };
}

async function WeaponDetail({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [t, tc, format, locale, result, all] = await Promise.all([
    getTranslations("Weapons"),
    getTranslations("Common"),
    getFormatter(),
    getLocale(),
    getWeapon(slug),
    getWeapons(),
  ]);
  if (!result.ok) return <LoadError />;
  const weapon = result.data;
  if (!weapon) notFound();
  const { description } = localized(weapon, locale);
  const marks = sortedMarks(weapon);
  const base = marks[0];
  const maxima = statMaxima(all.ok ? all.data : [weapon]);
  const sale = await getWeaponItems(weapon.id);
  const saleFor = (mark: number) => (sale.ok ? sale.data.find((i) => i.weapon_mark === mark) : undefined);
  const money = (v: number) => t("units.research_cost", { value: format.number(v) });

  return (
    <article className="flex flex-col gap-8">
      <header className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-accent/80 via-card to-card p-6 md:p-8">
        <div aria-hidden className="absolute top-1/2 -right-10 size-72 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl md:right-6" />
        <GameImage
          src={base?.image_url ?? weapon.image_url}
          alt={weapon.name_en}
          priority
          className="pointer-events-none absolute top-6 -right-6 size-40 opacity-40 md:top-1/2 md:right-6 md:size-80 md:-translate-y-1/2 md:opacity-100"
          fallback={
            <WeaponIcon
              category={weapon.category}
              className="pointer-events-none absolute -right-6 -bottom-4 h-40 w-[26rem] max-w-none text-primary/15 md:-right-2 md:h-52 md:w-[34rem]"
            />
          }
        />
        <div className="relative flex flex-col gap-3 md:max-w-[calc(100%-22rem)]">
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {weapon.category ? t(`categories.${weapon.category}`) : <PendingValue />}
            {weapon.beginner_pick && (
              <span className="inline-flex items-center gap-1 font-heading font-semibold tracking-wider uppercase bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                <SparklesIcon className="size-3" aria-hidden />
                {t("beginnerPick")}
              </span>
            )}
            {weapon.loot_only && <span className="font-heading font-semibold tracking-wider uppercase border bg-background/60 px-2 py-0.5 text-xs">{t("lootOnly")}</span>}
          </p>
          <h1 className="text-5xl font-bold uppercase md:text-7xl">{weapon.name_en}</h1>
          {description && <p className="max-w-xl text-muted-foreground">{description}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {marks.length === 1 && base && saleFor(base.mark)?.fence_max != null && (
              <span className="inline-flex items-center gap-2 rounded-xl border bg-background/60 px-3 py-2 text-sm">
                <CoinsIcon className="size-4 text-primary" aria-hidden />
                <span className="text-muted-foreground">{t("fenceSale")}</span>
                <span className="font-semibold tabular-nums">{money(saleFor(base.mark)!.fence_max!)}</span>
              </span>
            )}
            {weapon.loot_only ? (
              <span className="inline-flex items-center gap-2 rounded-xl border bg-background/60 px-3 py-2 text-sm">
                <PackageIcon className="size-4 text-primary" aria-hidden />
                {t("howLoot")}
              </span>
            ) : (
              <>
                <span className="inline-flex items-center gap-2 rounded-xl border bg-background/60 px-3 py-2 text-sm">
                  <ShoppingCartIcon className="size-4 text-primary" aria-hidden />
                  <span className="text-muted-foreground">{t("buyPrice")}</span>
                  {weapon.buy_price === null ? (
                    <PendingValue />
                  ) : (
                    <span className="font-semibold tabular-nums">
                      {t("units.research_cost", { value: format.number(weapon.buy_price) })}
                      {!weapon.buy_price_confirmed && <ApproxBadge />}
                    </span>
                  )}
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl border bg-background/60 px-3 py-2 text-sm text-muted-foreground">
                  <FlaskConicalIcon className="size-4 text-primary" aria-hidden />
                  {t("howResearch")}
                </span>
              </>
            )}
          </div>
        </div>
      </header>

      {base && (
        <section aria-labelledby="stats" className="hud-panel p-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="stats" className="text-lg font-semibold uppercase">
              {t("stats")} <span className="text-sm text-muted-foreground">Mk{base.mark}</span>
            </h2>
            <p className="text-xs text-muted-foreground">{t("vsMax")}</p>
          </div>
          <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {MAIN_STATS.map((s) => (
              <StatBar key={s} label={t(`statLabels.${s}`)} value={comparableStat(weapon, base, s)} max={maxima[s]}>
                <span className="text-base">
                  <StatValue stat={s} value={markStat(weapon, base, s)} pellets={weapon.pellets} />
                </span>
              </StatBar>
            ))}
          </div>
        </section>
      )}

      {marks.length > 1 && (
        <section aria-labelledby="versions" className="flex flex-col gap-3">
          <h2 id="versions" className="text-lg font-semibold uppercase">{t("progression")}</h2>
          <ol className="grid gap-3 md:grid-flow-col md:auto-cols-fr">
            {marks.map((m, i) => {
              const prev = marks[i - 1];
              const up = (key: "magazine" | "range_m") =>
                prev && m[key] !== null && prev[key] !== null && m[key]! > prev[key]! ? m[key]! - prev[key]! : 0;
              return (
                <li key={m.mark} className="relative flex flex-col gap-3 hud-panel p-4">
                  {i > 0 && (
                    <ArrowRightIcon
                      className="absolute top-1/2 -left-3 hidden size-5 -translate-y-1/2 rounded-full bg-background text-primary md:block"
                      aria-hidden
                    />
                  )}
                  <GameImage src={m.image_url} alt={`${weapon.name_en} Mk${m.mark}`} className="mx-auto size-24" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-2xl tracking-wide">Mk{m.mark}</span>
                    {!weapon.loot_only && (
                      <span className="inline-flex items-center gap-1 font-heading font-semibold tracking-wider uppercase border px-2 py-0.5 text-xs text-muted-foreground" title={t("tier")}>
                        <MapPinIcon className="size-3" aria-hidden />
                        {m.district_tier === null ? <PendingValue /> : t("tierShort", { tier: m.district_tier })}
                      </span>
                    )}
                  </div>
                  {!weapon.loot_only && (
                    <div>
                      <p className="text-xs text-muted-foreground">{t("statLabels.research_cost")}</p>
                      <p className="text-xl font-bold text-primary">
                        <StatValue stat="research_cost" value={m.research_cost} />
                      </p>
                    </div>
                  )}
                  <dl className="grid grid-cols-2 gap-2 border-t pt-3 text-sm">
                    {(["magazine", "range_m"] as const).map((k) => (
                      <div key={k}>
                        <dt className="text-xs text-muted-foreground">{t(`statLabels.${k}`)}</dt>
                        <dd className="flex items-baseline gap-1.5 font-medium">
                          <StatValue stat={k} value={m[k]} />
                          {up(k) > 0 && (
                            <span className={cn("text-xs font-semibold text-emerald-400")}>+{format.number(up(k))}</span>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <FenceSale item={saleFor(m.mark)} label={t("fenceSale")} money={money} />
                </li>
              );
            })}
          </ol>
          <p className="text-xs text-muted-foreground">{t("mkNote")} {t("fenceSaleHint")}</p>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button render={<Link href={{ pathname: "/compare", query: { w: `${weapon.slug}.mk${base?.mark ?? 1}` } }} />} nativeButton={false}>
          <ScaleIcon />
          {t("compare")}
        </Button>
      </div>

      <SourcesNote>
        {weapon.source_url && (
          <p>
            {tc("source")}: <ExternalLink href={weapon.source_url}>ROB RUN Wiki</ExternalLink>
          </p>
        )}
        <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
      </SourcesNote>
    </article>
  );
}

function FenceSale({ item, label, money }: { item?: Item; label: string; money: (v: number) => string }) {
  if (!item || item.fence_min === null || item.fence_max === null) return null;
  return (
    <Link
      href={`/items/${item.slug}`}
      className="-mx-1 flex items-center justify-between gap-2 rounded-lg px-1 py-1 text-sm hover:bg-muted"
    >
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <CoinsIcon className="size-3.5 text-primary" aria-hidden />
        {label}
      </span>
      <span className="font-medium tabular-nums">
        {money(item.fence_min)} – {money(item.fence_max)}
      </span>
    </Link>
  );
}

export default async function WeaponPage({ params }: Props) {
  const t = await getTranslations("Weapons");
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10 md:py-14">
      <Link
        href="/weapons"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t("back")}
      </Link>
      <Suspense fallback={<SkeletonBlock className="h-96" />}>
        <WeaponDetail params={params} />
      </Suspense>
    </div>
  );
}

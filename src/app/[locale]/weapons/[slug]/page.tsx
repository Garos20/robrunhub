import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowLeftIcon, ScaleIcon, SparklesIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { ApproxBadge } from "@/components/game/approx-value";
import { PendingValue } from "@/components/game/pending-value";
import { StatValue } from "@/components/game/stat-value";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getWeapon } from "@/lib/data/game";
import { GAME_DATA_VERSION } from "@/lib/game-version";
import { localized, markStat, sortedMarks, type MarkStat } from "@/lib/types/game";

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
  const [t, tc, format, locale, result] = await Promise.all([
    getTranslations("Weapons"),
    getTranslations("Common"),
    getFormatter(),
    getLocale(),
    getWeapon(slug),
  ]);
  if (!result.ok) return <LoadError />;
  const weapon = result.data;
  if (!weapon) notFound();
  const { description } = localized(weapon, locale);
  const marks = sortedMarks(weapon);
  const base = marks[0];

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {weapon.category ? t(`categories.${weapon.category}`) : <PendingValue />}
          {weapon.beginner_pick && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
              <SparklesIcon className="size-3" aria-hidden />
              {t("beginnerPick")}
            </span>
          )}
          {weapon.loot_only && <span className="rounded-full border px-2 py-0.5 text-xs">{t("lootOnly")}</span>}
        </p>
        <h1 className="text-4xl font-bold uppercase md:text-6xl">{weapon.name_en}</h1>
        {description && <p className="max-w-2xl text-muted-foreground">{description}</p>}
      </header>

      {base && (
        <section>
          <h2 className="sr-only">{t("stats")}</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {MAIN_STATS.map((s) => (
              <div key={s} className="rounded-xl border bg-card p-4">
                <dt className="text-xs text-muted-foreground">{t(`statLabels.${s}`)}</dt>
                <dd className="mt-1 text-xl font-semibold">
                  <StatValue stat={s} value={markStat(weapon, base, s)} pellets={weapon.pellets} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold uppercase">{t("howToGet")}</h2>
        <p className="mt-2 text-sm">{weapon.loot_only ? t("howLoot") : t("howResearch")}</p>
        {!weapon.loot_only && (
          <p className="mt-2 text-sm">
            <span className="text-muted-foreground">{t("buyPrice")}: </span>
            {weapon.buy_price === null ? (
              <PendingValue />
            ) : (
              <>
                <span className="font-semibold tabular-nums">{t("units.research_cost", { value: format.number(weapon.buy_price) })}</span>
                {!weapon.buy_price_confirmed && <ApproxBadge />}
              </>
            )}
          </p>
        )}
      </section>

      {marks.length > 1 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold uppercase">{t("versions")}</h2>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-[26rem] text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="px-4 py-2 font-medium">{t("version")}</th>
                  <th scope="col" className="px-4 py-2 font-medium">{t("statLabels.magazine")}</th>
                  <th scope="col" className="px-4 py-2 font-medium">{t("statLabels.range_m")}</th>
                  <th scope="col" className="px-4 py-2 font-medium">{t("statLabels.research_cost")}</th>
                  <th scope="col" className="px-4 py-2 font-medium">{t("tier")}</th>
                </tr>
              </thead>
              <tbody>
                {marks.map((m) => (
                  <tr key={m.mark} className="border-b last:border-0">
                    <th scope="row" className="px-4 py-2 text-left font-heading tracking-wide">Mk{m.mark}</th>
                    <td className="px-4 py-2"><StatValue stat="magazine" value={m.magazine} /></td>
                    <td className="px-4 py-2"><StatValue stat="range_m" value={m.range_m} /></td>
                    <td className="px-4 py-2">
                      {weapon.loot_only ? "—" : <StatValue stat="research_cost" value={m.research_cost} />}
                    </td>
                    <td className="px-4 py-2">
                      {weapon.loot_only ? "—" : m.district_tier === null ? <PendingValue /> : t("tierValue", { tier: m.district_tier })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">{t("mkNote")}</p>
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

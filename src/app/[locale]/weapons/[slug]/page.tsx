import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowLeftIcon, ExternalLinkIcon, ScaleIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { PendingValue } from "@/components/game/pending-value";
import { StatValue } from "@/components/game/stat-value";
import { StatusBadge } from "@/components/game/status-badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getWeapon } from "@/lib/data/game";
import { localized, WEAPON_STATS } from "@/lib/types/game";

type Props = PageProps<"/[locale]/weapons/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [locale, result] = await Promise.all([getLocale(), getWeapon(slug)]);
  if (!result.ok || !result.data) return {};
  const { name, description } = localized(result.data, locale);
  return { title: name, description: description ?? undefined };
}

async function WeaponDetail({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [t, tc, locale, result] = await Promise.all([
    getTranslations("Weapons"),
    getTranslations("Common"),
    getLocale(),
    getWeapon(slug),
  ]);
  if (!result.ok) return <LoadError />;
  const weapon = result.data;
  if (!weapon) notFound();
  const { name, description } = localized(weapon, locale);

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">
            {weapon.category ? t(`categories.${weapon.category}`) : <PendingValue />}
          </span>
          <StatusBadge status={weapon.status} />
        </div>
        <h1 className="text-4xl font-bold uppercase md:text-6xl">{name}</h1>
        {description && <p className="max-w-2xl text-muted-foreground">{description}</p>}
      </header>

      {weapon.image_url && (
        // eslint-disable-next-line @next/next/no-img-element -- URLs externas sin dominio fijo
        <img
          src={weapon.image_url}
          alt={name}
          className="max-h-72 w-full rounded-xl border bg-card object-contain p-4"
        />
      )}

      <section>
        <h2 className="text-xl font-semibold uppercase">{t("stats")}</h2>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {WEAPON_STATS.map((s) => (
            <div key={s} className="rounded-xl border bg-card p-4">
              <dt className="text-xs text-muted-foreground">{t(`statLabels.${s}`)}</dt>
              <dd className="mt-1 text-lg font-semibold">
                <StatValue stat={s} value={weapon[s]} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button render={<Link href={{ pathname: "/compare", query: { w: weapon.slug } }} />} nativeButton={false}>
          <ScaleIcon />
          {t("compare")}
        </Button>
        {weapon.source_url && (
          <a
            href={weapon.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
          >
            {tc("source")}
            <ExternalLinkIcon className="size-3.5" aria-hidden />
          </a>
        )}
      </div>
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
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}>
        <WeaponDetail params={params} />
      </Suspense>
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { MoreInfo } from "@/components/common/more-info";
import { PageHeader } from "@/components/common/page-header";
import { QuickGuide } from "@/components/common/quick-guide";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { WeaponHighlights } from "@/components/weapons/weapon-highlights";
import { WeaponsBrowser } from "@/components/weapons/weapons-browser";
import { Link } from "@/i18n/navigation";
import { getWeapons } from "@/lib/data/game";
import { GAME_DATA_VERSION, ROBRUNWIKI_URL } from "@/lib/game-version";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Weapons");
  return { title: t("title"), description: t("subtitle") };
}

async function WeaponsList() {
  const [t, result] = await Promise.all([getTranslations("Weapons"), getWeapons()]);
  if (!result.ok) return <LoadError />;
  if (result.data.length === 0) {
    return <p className="border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>;
  }
  return <WeaponsBrowser weapons={result.data} />;
}

export default async function WeaponsPage() {
  const [t, tc, weapons] = await Promise.all([getTranslations("Weapons"), getTranslations("Common"), getWeapons()]);
  const list = weapons.ok ? weapons.data : [];
  const glossary = ["dps", "damage", "pellets", "range", "tier"] as const;
  return (
    <div>
      <PageHeader
        image="/backgrounds/weapons.webp"
        navKey="weapons"
        eyebrow={t("hero.eyebrow", { count: list.length })}
        title={t("hero.title")}
        subtitle={t("hero.tagline")}
        aside={list.length > 0 ? <WeaponHighlights weapons={list} /> : undefined}
        actions={
          <Link
            href="/compare"
            className="group inline-flex items-center gap-2 border-b border-foreground/40 pb-1 font-heading text-lg font-semibold tracking-[0.12em] uppercase transition-colors hover:border-primary hover:text-primary"
          >
            {t("compare")}
            <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        }
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-14 px-4 py-12 md:py-16">
        <Suspense fallback={<SkeletonBlock className="h-96" />}>
          <WeaponsList />
        </Suspense>
        <QuickGuide beginner={t.raw("tips.beginner") as string[]} veteran={t.raw("tips.veteran") as string[]} />
        <MoreInfo>
          {glossary.map((k) => (
            <p key={k}>{t(`glossary.${k}`)}</p>
          ))}
          <p>{t("mkNote")}</p>
        </MoreInfo>
        <SourcesNote>
          <p>{t.rich("sources", { wiki: (c) => <ExternalLink href={ROBRUNWIKI_URL}>{c}</ExternalLink> })}</p>
          <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
        </SourcesNote>
      </div>
    </div>
  );
}

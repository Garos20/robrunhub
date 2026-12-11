import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { MoreInfo } from "@/components/common/more-info";
import { PageHeader, Voice } from "@/components/common/page-header";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { WeaponCompare } from "@/components/weapons/weapon-compare";
import { getWeapons } from "@/lib/data/game";
import { GAME_DATA_VERSION, ROBRUNWIKI_URL } from "@/lib/game-version";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Compare");
  return { title: t("title"), description: t("subtitle") };
}

async function Comparator() {
  const [t, result] = await Promise.all([getTranslations("Compare"), getWeapons()]);
  if (!result.ok) return <LoadError />;
  if (result.data.length === 0) {
    return (
      <p className="border border-dashed p-8 text-center text-sm text-muted-foreground">{t("noWeapons")}</p>
    );
  }
  // La selección se lee de la URL (?w=…) en el cliente.
  return <WeaponCompare weapons={result.data} />;
}

export default async function ComparePage() {
  const [t, tw, tc] = await Promise.all([
    getTranslations("Compare"),
    getTranslations("Weapons"),
    getTranslations("Common"),
  ]);
  return (
    <div>
      <PageHeader
        image="/backgrounds/weapons.webp"
        navKey="compare"
        eyebrow={t("hero.eyebrow")}
        title={t.rich("hero.title", { v: (c) => <Voice>{c}</Voice> })}
        subtitle={t("hero.tagline")}
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-14 px-4 py-12 md:py-16">
      <Suspense fallback={<SkeletonBlock className="h-40" />}>
        <Comparator />
      </Suspense>
      <MoreInfo>
        <p>{tw("glossary.dps")}</p>
        <p>{tw("glossary.damage")}</p>
        <p>{tw("glossary.pellets")}</p>
        <p>{tw("glossary.range")}</p>
        <p>{tw("mkNote")}</p>
      </MoreInfo>
      <SourcesNote>
        <p>{tw.rich("sources", { wiki: (c) => <ExternalLink href={ROBRUNWIKI_URL}>{c}</ExternalLink> })}</p>
        <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
      </SourcesNote>
      </div>
    </div>
  );
}

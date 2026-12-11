import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { MoreInfo } from "@/components/common/more-info";
import { PageHeader } from "@/components/common/page-header";
import { QuickGuide } from "@/components/common/quick-guide";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { HeistsList } from "@/components/heists/heists-list";
import { getHeists } from "@/lib/data/game";
import { GAME_DATA_VERSION } from "@/lib/game-version";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Heists");
  return { title: t("title"), description: t("subtitle") };
}

async function Heists() {
  const [t, result] = await Promise.all([getTranslations("Heists"), getHeists()]);
  if (!result.ok) return <LoadError />;
  if (result.data.length === 0) {
    return (
      <p className="border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
    );
  }
  return <HeistsList heists={result.data} />;
}

export default async function HeistsPage() {
  const [t, tc, heists] = await Promise.all([getTranslations("Heists"), getTranslations("Common"), getHeists()]);
  return (
    <div>
      <PageHeader
        image="/backgrounds/heists.webp"
        navKey="heists"
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title", { count: heists.ok ? heists.data.length : 0 })}
        subtitle={t("hero.tagline")}
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-14 px-4 py-12 md:py-16">
      <Suspense fallback={<SkeletonBlock className="h-96" />}>
        <Heists />
      </Suspense>
      <QuickGuide beginner={t.raw("tips.beginner") as string[]} veteran={t.raw("tips.veteran") as string[]} />
      <MoreInfo>
        <p>{t("glossary.loot")}</p>
        <p>{t("glossary.time")}</p>
        <p>{t("glossary.keys")}</p>
      </MoreInfo>
      <SourcesNote>
        <p>
          {t("sources")}{" "}
          <ExternalLink href="https://www.robrundatabase.com/blog/best-heists-ranked-by-payout">robrundatabase.com</ExternalLink>
          {" · "}
          <ExternalLink href="https://robbyrun.com/en/guide/getting-started/">robbyrun.com</ExternalLink>
          {" · "}
          <ExternalLink href="https://robrunwiki.net/heist-targets/">robrunwiki.net</ExternalLink>
        </p>
        <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
      </SourcesNote>
      </div>
    </div>
  );
}

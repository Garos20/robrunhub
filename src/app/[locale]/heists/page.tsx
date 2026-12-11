import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { MoreInfo } from "@/components/common/more-info";
import { SectionTitle } from "@/components/common/section-title";
import { QuickGuide } from "@/components/common/quick-guide";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { HeistBoard } from "@/components/heists/heist-board";
import { HeistsList } from "@/components/heists/heists-list";
import { LootTimeChart } from "@/components/heists/loot-time-chart";
import { getHeists } from "@/lib/data/game";
import { getMapData } from "@/lib/data/map";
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
  return (
    <>
      <section aria-labelledby="loot-time">
        <SectionTitle index="01" id="loot-time" title={t("chart.title")} />
        <p className="voice -mt-4 mb-8 max-w-2xl text-2xl text-foreground/70">{t("chart.subtitle")}</p>
        <LootTimeChart heists={result.data} />
      </section>
      <section aria-labelledby="heist-list">
        <SectionTitle index="02" id="heist-list" title={t("board.listTitle")} />
        <HeistsList heists={result.data} />
      </section>
    </>
  );
}

export default async function HeistsPage() {
  const [t, tc, heists, map] = await Promise.all([getTranslations("Heists"), getTranslations("Common"), getHeists(), getMapData()]);
  // Tipo de sitio de cada robo (joyería, banco…), para su icono en el plano.
  const kinds = Object.fromEntries(
    map.ok ? map.data.pois.filter((p) => p.heist_slug && p.kind !== "fuse_box").map((p) => [p.heist_slug!, p.kind]) : [],
  );
  return (
    <div>
      {heists.ok && heists.data.length > 0 && <HeistBoard heists={heists.data} kinds={kinds} />}
      <div className="mx-auto flex max-w-7xl flex-col gap-20 px-4 py-14 md:py-20">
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

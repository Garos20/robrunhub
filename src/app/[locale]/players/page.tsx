import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MoreInfo } from "@/components/common/more-info";
import { PageHeader } from "@/components/common/page-header";
import { SectionTitle } from "@/components/common/section-title";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { PlayerSearch } from "@/components/players/player-search";
import { Ranking } from "@/components/players/ranking";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Players");
  return { title: t("title"), description: t("subtitle") };
}

async function RankingPage({ searchParams }: Pick<PageProps<"/[locale]/players">, "searchParams">) {
  const { page } = await searchParams;
  const n = Number(Array.isArray(page) ? page[0] : page);
  return <Ranking page={Number.isInteger(n) && n > 0 ? n : 1} />;
}

export default async function PlayersPage({ searchParams }: PageProps<"/[locale]/players">) {
  const t = await getTranslations("Players");
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-10 md:py-14">
      <PageHeader title={t("title")} subtitle={t("subtitle")} image="/backgrounds/players.webp" navKey="players" />
      <PlayerSearch />
      <section className="flex flex-col gap-4">
        <div>
          <SectionTitle index="01" title={t("rankingTitle")} />
          <p className="-mt-3 text-sm text-muted-foreground">{t("rankingHint")}</p>
        </div>
        <Suspense fallback={<SkeletonBlock className="h-96" />}>
          <RankingPage searchParams={searchParams} />
        </Suspense>
      </section>
      <MoreInfo>
        <p>{t("whyNoName")}</p>
        <p>{t("howItGrows")}</p>
        <p>{t("privacy")}</p>
        <p>{t("source")}</p>
      </MoreInfo>
    </div>
  );
}

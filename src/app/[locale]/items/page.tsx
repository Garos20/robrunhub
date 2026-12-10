import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { MoreInfo } from "@/components/common/more-info";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { ItemsExplorer } from "@/components/items/items-explorer";
import { getHeists } from "@/lib/data/game";
import { getLootMap } from "@/lib/data/map";
import { getItemUses } from "@/lib/data/item-uses";
import { getAuthoritySteps, getItems } from "@/lib/data/items";
import { GAME_DATA_VERSION, ROBRUNWIKI_DATA_URL, ROBRUNWIKI_ITEMS_URL } from "@/lib/game-version";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Items");
  return { title: t("title"), description: t("subtitle") };
}

async function Catalog() {
  const [t, result, uses, authority, map, heists] = await Promise.all([
    getTranslations("Items"),
    getItems(),
    getItemUses(),
    getAuthoritySteps(),
    getLootMap(),
    getHeists(),
  ]);
  if (!result.ok) return <LoadError />;
  if (result.data.length === 0) {
    return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>;
  }
  return (
    <ItemsExplorer
      items={result.data}
      uses={uses.ok ? uses.data : {}}
      authority={authority.ok ? authority.data : []}
      groups={map.ok ? map.data.groups : []}
      loot={map.ok ? map.data.loot : []}
      buildings={heists.ok ? heists.data.map(({ slug, name_en, name_es, district }) => ({ slug, name_en, name_es, district })) : []}
    />
  );
}

export default async function ItemsPage() {
  const [t, tc] = await Promise.all([getTranslations("Items"), getTranslations("Common")]);
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 md:py-14">
      <PageHeader title={t("title")} subtitle={t("subtitle")} image="/backgrounds/items.webp" navKey="items" />
      <Suspense fallback={<SkeletonBlock className="h-[32rem]" />}>
        <Catalog />
      </Suspense>
      <MoreInfo>
        <p>{t("glossary.fence")}</p>
        <p>{t("glossary.noPrice")}</p>
        <p>{t("glossary.names")}</p>
      </MoreInfo>
      <SourcesNote>
        <p>{t.rich("sources", { wiki: (c) => <ExternalLink href={ROBRUNWIKI_ITEMS_URL}>{c}</ExternalLink> })}</p>
        <p>{t.rich("map.source", { wiki: (c) => <ExternalLink href={ROBRUNWIKI_DATA_URL}>{c}</ExternalLink> })}</p>
        <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
        <p>{t("translationNote")}</p>
      </SourcesNote>
    </div>
  );
}

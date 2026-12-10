import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { LootyBayMap } from "@/components/map/looty-bay-map";
import { getHeists } from "@/lib/data/game";
import { getItems } from "@/lib/data/items";
import { getLootMap } from "@/lib/data/map";
import { GAME_DATA_VERSION, ROBRUNWIKI_DATA_URL } from "@/lib/game-version";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Map");
  return { title: t("title"), description: t("subtitle") };
}

async function MapData() {
  const [map, heists, items] = await Promise.all([getLootMap(), getHeists(), getItems()]);
  if (!map.ok || !heists.ok || !items.ok) return <LoadError />;
  return (
    <LootyBayMap
      groups={map.data.groups}
      loot={map.data.loot}
      places={heists.data.map((h) => ({
        slug: h.slug,
        name_en: h.name_en,
        name_es: h.name_es,
        district: h.district,
        loot_min: h.loot_min,
        loot_max: h.loot_max,
        time_seconds: h.time_seconds,
        gear: h.gear,
        description_en: h.description_en,
        description_es: h.description_es,
      }))}
      items={items.data.map((i) => ({
        slug: i.slug,
        game_id: i.game_id,
        category: i.category,
        name_en: i.name_en,
        name_es: i.name_es,
        rarity: i.rarity,
        image_url: i.image_url,
        fence_max: i.fence_max,
      }))}
    />
  );
}

export default async function MapPage() {
  const [t, tc] = await Promise.all([getTranslations("Map"), getTranslations("Common")]);
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 md:py-10">
      <PageHeader title={t("title")} subtitle={t("subtitle")} navKey="map" />
      <Suspense fallback={<SkeletonBlock className="aspect-[1000/650] w-full" />}>
        <MapData />
      </Suspense>
      <SourcesNote>
        <p>{t.rich("source", { wiki: (c) => <ExternalLink href={ROBRUNWIKI_DATA_URL}>{c}</ExternalLink> })}</p>
        <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
        <p>{t("drawingNote")}</p>
      </SourcesNote>
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { LootyBayMap } from "@/components/map/looty-bay-map";
import { getHeists } from "@/lib/data/game";
import { getItems } from "@/lib/data/items";
import { getMapData } from "@/lib/data/map";
import { GAME_DATA_VERSION, ROBRUNWIKI_MAP_URL } from "@/lib/game-version";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Map");
  return { title: t("title"), description: t("subtitle") };
}

async function MapData() {
  const [map, heists, items] = await Promise.all([getMapData(), getHeists(), getItems()]);
  if (!map.ok || !heists.ok || !items.ok) return <LoadError />;
  return (
    <LootyBayMap
      data={map.data}
      heists={heists.data.map(({ slug, loot_min, loot_max, time_seconds, gear }) => ({ slug, loot_min, loot_max, time_seconds, gear }))}
      items={items.data.map(({ slug, game_id, category, name_en, name_es, rarity, image_url, fence_max }) => ({
        slug,
        game_id,
        category,
        name_en,
        name_es,
        rarity,
        image_url,
        fence_max,
      }))}
    />
  );
}

export default async function MapPage() {
  const [t, tc] = await Promise.all([getTranslations("Map"), getTranslations("Common")]);
  return (
    <div className="mx-auto flex max-w-[110rem] flex-col gap-4 px-4 py-6 md:py-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">{t("hero.eyebrow")}</p>
          <h1 className="mt-2 text-6xl leading-[0.85] font-extrabold uppercase md:text-7xl">{t("title")}</h1>
        </div>
        <p className="voice max-w-md text-xl leading-snug text-foreground/70 sm:text-right md:text-2xl">{t("subtitle")}</p>
      </header>
      <Suspense fallback={<SkeletonBlock className="h-[calc(56dvh+3rem)] w-full lg:h-[min(calc(100dvh-10rem),59rem)]" />}>
        <MapData />
      </Suspense>
      <SourcesNote>
        <p>{t.rich("source", { wiki: (c) => <ExternalLink href={ROBRUNWIKI_MAP_URL}>{c}</ExternalLink> })}</p>
        <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
        <p>{t("drawingNote")}</p>
      </SourcesNote>
    </div>
  );
}

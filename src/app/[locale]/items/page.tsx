import { Suspense } from "react";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { MoreInfo } from "@/components/common/more-info";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { GameImage } from "@/components/game/game-image";
import { ItemsBrowser } from "@/components/items/items-browser";
import { NO_RARITY, RARITY_STYLE } from "@/components/items/item-style";
import { Link } from "@/i18n/navigation";
import { getItemUses } from "@/lib/data/item-uses";
import { getAuthoritySteps, getItems } from "@/lib/data/items";
import { GAME_DATA_VERSION, ROBRUNWIKI_ITEMS_URL } from "@/lib/game-version";
import { itemName, type Item } from "@/lib/types/items";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Items");
  return { title: t("title"), description: t("subtitle") };
}

async function Catalog() {
  const [t, result, uses, authority] = await Promise.all([
    getTranslations("Items"),
    getItems(),
    getItemUses(),
    getAuthoritySteps(),
  ]);
  if (!result.ok) return <LoadError />;
  if (result.data.length === 0) {
    return <p className="border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>;
  }
  return <ItemsBrowser items={result.data} uses={uses.ok ? uses.data : {}} authority={authority.ok ? authority.data : []} />;
}

/** Lote destacado: el objeto de valor que más paga el perista (sale de los datos). */
async function FeaturedLot({ items }: { items: Item[] }) {
  const [t, format, locale] = await Promise.all([getTranslations("Items"), getFormatter(), getLocale()]);
  const ranked = items
    .filter((i) => i.image_url && i.fence_max !== null)
    .sort((a, b) => (b.fence_max ?? 0) - (a.fence_max ?? 0));
  const item = ranked.find((i) => i.category === "valuables") ?? ranked[0];
  if (!item) return null;
  const style = item.rarity ? RARITY_STYLE[item.rarity] : NO_RARITY;
  return (
    <Link href={`/items/${item.slug}`} className="group relative block">
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 mx-auto size-80 rounded-full bg-[radial-gradient(circle,oklch(0.8_0.15_78/0.16),transparent_65%)]"
      />
      <GameImage
        src={item.image_url}
        alt={itemName(item, locale)}
        priority
        className="mx-auto size-56 drop-shadow-[0_40px_50px_rgba(0,0,0,0.85)] transition-transform duration-700 group-hover:scale-105 md:size-72"
      />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-t pt-5">
        <div className="min-w-0">
          <p className="eyebrow">
            {t("hero.featured")} · <span className={style.text}>{item.rarity ? t(`rarities.${item.rarity}`) : ""}</span>
          </p>
          <p className="voice mt-2 text-4xl leading-none group-hover:text-primary md:text-5xl">{itemName(item, locale)}</p>
        </div>
        <div className="text-right">
          <p className="eyebrow">{t("hero.fencePays")}</p>
          <p className="mt-2 font-mono text-xl tabular-nums md:text-2xl">
            {item.fence_min !== null && item.fence_min !== item.fence_max && (
              <>
                {format.number(item.fence_min)} <span className="text-muted-foreground">–</span>{" "}
              </>
            )}
            {format.number(item.fence_max ?? 0)} <span className="text-primary">$</span>
          </p>
        </div>
      </div>
    </Link>
  );
}

export default async function ItemsPage() {
  const [t, tc, items] = await Promise.all([getTranslations("Items"), getTranslations("Common"), getItems()]);
  const list = items.ok ? items.data : [];
  return (
    <div>
      <PageHeader
        image="/backgrounds/items.webp"
        navKey="items"
        eyebrow={t("hero.eyebrow", { count: list.length })}
        title={t("hero.title")}
        subtitle={t("hero.tagline")}
        aside={list.length > 0 ? <FeaturedLot items={list} /> : undefined}
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 py-12 md:py-16">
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
          <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
          <p>{t("translationNote")}</p>
        </SourcesNote>
      </div>
    </div>
  );
}

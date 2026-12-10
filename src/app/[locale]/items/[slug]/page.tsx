import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowLeftIcon, ArrowRightIcon, CoinsIcon, MapPinIcon, PenToolIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { GameImage } from "@/components/game/game-image";
import { PendingValue } from "@/components/game/pending-value";
import { CATEGORY_ICONS, NO_RARITY, RARITY_STYLE } from "@/components/items/item-style";
import { Link } from "@/i18n/navigation";
import { getItemUses } from "@/lib/data/item-uses";
import { getAuthoritySteps, getItem, getItems } from "@/lib/data/items";
import { GAME_DATA_VERSION } from "@/lib/game-version";
import { itemDescription, itemName } from "@/lib/types/items";
import { localName } from "@/lib/types/map";
import { getMapData } from "@/lib/data/map";
import { DISTRICT_STYLE, type DistrictKey } from "@/lib/map-layout";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[locale]/items/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [locale, result] = await Promise.all([getLocale(), getItem(slug)]);
  if (!result.ok || !result.data) return {};
  return { title: itemName(result.data, locale) };
}

async function ItemDetail({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [t, tc, tm, format, locale, result, all, uses, authority, map] = await Promise.all([
    getTranslations("Items"),
    getTranslations("Common"),
    getTranslations("Map"),
    getFormatter(),
    getLocale(),
    getItem(slug),
    getItems(),
    getItemUses(),
    getAuthoritySteps(),
    getMapData(),
  ]);
  if (!result.ok) return <LoadError />;
  const item = result.data;
  if (!item) notFound();

  const name = itemName(item, locale);
  const style = item.rarity ? RARITY_STYLE[item.rarity] : NO_RARITY;
  const Icon = CATEGORY_ICONS[item.category];
  const money = (v: number) => t("money", { value: format.number(v) });
  const usedIn = uses.ok ? (uses.data[item.game_id] ?? []) : [];
  const description = itemDescription(item, locale);
  // Dónde encontrarlo: edificios (y calles) con puntos de botín donde sale este objeto, según el mapa
  const where = (() => {
    type Place = { key: string; name: string; district: string | null; points: number; query: Record<string, string> };
    if (!map.ok) return { places: [] as Place[], total: 0 };
    const byKey = new Map<string, Place>();
    const poiByHeist = new Map(map.data.pois.filter((x) => x.heist_slug).map((x) => [x.heist_slug!, x]));
    let total = 0;
    for (const pt of map.data.points) {
      if (!pt.loot.some((l) => l.item === item.game_id)) continue;
      total++;
      const poi = pt.heist_slug ? poiByHeist.get(pt.heist_slug) : undefined;
      const key = pt.heist_slug ?? `street:${pt.district}`;
      const cur = byKey.get(key) ?? {
        key,
        name: poi ? localName(poi, locale) : t("where.street"),
        district: pt.district,
        points: 0,
        query: pt.heist_slug ? { place: pt.heist_slug } : { point: pt.id },
      };
      cur.points++;
      byKey.set(key, cur);
    }
    // Lugares que la wiki da como «se puede encontrar» aunque no tengamos el punto exacto
    for (const poi of map.data.pois) {
      if (!poi.loot.includes(item.game_id)) continue;
      const key = poi.heist_slug ?? poi.id;
      if (!byKey.has(key))
        byKey.set(key, { key, name: localName(poi, locale), district: poi.district, points: 0, query: { poi: poi.id } });
    }
    return { places: [...byKey.values()].sort((x, y) => y.points - x.points), total };
  })();
  const step = authority.ok ? authority.data.find((s) => s.tattoo_id === item.game_id) : undefined;

  // Objetos de la misma categoría con precio parecido.
  const related = all.ok
    ? all.data
        .filter((i) => i.category === item.category && i.id !== item.id)
        .sort((a, b) => Math.abs((a.fence_max ?? 0) - (item.fence_max ?? 0)) - Math.abs((b.fence_max ?? 0) - (item.fence_max ?? 0)))
        .slice(0, 6)
    : [];

  return (
    <article className="flex flex-col gap-8">
      <header className={cn("relative grid gap-6 overflow-hidden hud-panel p-6 md:grid-cols-[auto_1fr] md:items-center md:p-8", style.border)}>
        <div aria-hidden className={cn("absolute inset-0 bg-gradient-to-br to-transparent to-60%", style.glow)} />
        <div className="relative mx-auto flex size-48 items-center justify-center md:size-56">
          <div aria-hidden className={cn("absolute inset-6 rounded-full blur-3xl", style.dot, "opacity-20")} />
          <GameImage
            src={item.image_url}
            alt={name}
            priority
            className="relative size-full"
            fallback={<Icon className="size-20 text-muted-foreground/50" aria-hidden />}
          />
        </div>
        <div className="relative flex flex-col gap-3">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            {item.rarity && (
              <span className={cn("inline-flex items-center gap-1.5 font-heading font-semibold tracking-wider uppercase border bg-background/60 px-2.5 py-0.5 font-medium", style.text, style.border)}>
                <span className={cn("size-2 rounded-full", style.dot)} aria-hidden />
                {t(`rarities.${item.rarity}`)}
              </span>
            )}
            <Link
              href={{ pathname: "/items" }}
              className="inline-flex items-center gap-1.5 font-heading font-semibold tracking-wider uppercase border bg-background/60 px-2.5 py-0.5 text-muted-foreground hover:text-foreground"
            >
              <Icon className="size-3.5" aria-hidden />
              {t(`categories.${item.category}`)}
            </Link>
            {item.level !== null && (
              <span className="border border-primary/40 bg-background/60 px-2.5 py-0.5 font-mono text-xs text-primary uppercase">
                {t("level", { n: item.level })}
              </span>
            )}
          </p>
          <h1 className="text-5xl leading-[0.9] font-black uppercase md:text-7xl">{name}</h1>
          {name !== item.name_en && <p className="-mt-1 font-mono text-xs text-muted-foreground">{item.name_en}</p>}
          {description && <p className="max-w-2xl leading-relaxed text-muted-foreground">{description}</p>}

          {item.category === "tattoos" ? (
            <div className="mt-2 flex flex-col gap-1 border bg-background/60 p-4">
              <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <PenToolIcon className="size-3.5 text-primary" aria-hidden />
                {t("authority.howToGet")}
              </p>
              {step ? (
                <>
                  <p className="font-display text-4xl leading-none font-black text-primary tabular-nums">
                    {t("authority.cost", { years: step.years })}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("authority.howShort")}</p>
                  <Link
                    href={{ pathname: "/items", query: { category: "tattoos" }, hash: `authority-${step.years}` }}
                    className="mt-1 inline-flex w-fit items-center gap-1.5 text-sm text-primary hover:underline"
                  >
                    {t("authority.seeLadder")}
                    <ArrowRightIcon className="size-4" aria-hidden />
                  </Link>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">{t("authority.offLadderHint")}</p>
              )}
            </div>
          ) : (
          <div className="mt-2 flex flex-col gap-1 rounded-2xl border bg-background/60 p-4">
            <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CoinsIcon className="size-3.5 text-primary" aria-hidden />
              {t("fencePrice")}
            </p>
            {item.fence_min === null && item.fence_max === null ? (
              <p className="text-sm text-muted-foreground">{t("noFencePrice")}</p>
            ) : (
              <p className="text-3xl font-bold text-primary tabular-nums">
                {item.fence_min !== null ? money(item.fence_min) : <PendingValue />}
                <span className="text-muted-foreground"> – </span>
                {item.fence_max !== null ? money(item.fence_max) : <PendingValue />}
              </p>
            )}
            <p className="text-xs text-muted-foreground">{t("fenceHint")}</p>
          </div>
          )}

          {item.weapon && (
            <Link
              href={`/weapons/${item.weapon.slug}`}
              className="inline-flex w-fit items-center gap-2 rounded-xl border border-primary/40 bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:border-primary"
            >
              {t("weaponLink", { name: item.weapon.name_en })}
              <ArrowRightIcon className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      </header>

      {usedIn.length > 0 && (
        <section aria-labelledby="used-in" className="flex flex-col gap-3">
          <div>
            <h2 id="used-in" className="font-display text-3xl font-black uppercase">
              {t("usedInTitle")} <span className="text-primary">· {usedIn.length}</span>
            </h2>
            <p className="text-sm text-muted-foreground">{t("usedInHint")}</p>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {usedIn.map((h) => (
              <li key={h.slug}>
                <Link
                  href={{ pathname: "/heists", hash: h.slug }}
                  className="group flex items-center gap-3 hud-panel p-3 transition-colors hover:border-primary/50"
                >
                  <MapPinIcon className="size-4 shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold group-hover:text-primary">
                    {(locale === "es" && h.name_es) || h.name_en}
                  </span>
                  <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {where.places.length > 0 && (
        <section aria-labelledby="where-to-find" className="flex flex-col gap-3">
          <div>
            <h2 id="where-to-find" className="font-display text-3xl font-black uppercase">
              {t("where.title")} <span className="text-primary">· {where.places.length}</span>
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("where.hint", { count: where.total })}
            </p>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {where.places.map((p) => (
              <li key={p.key}>
                <Link
                  href={{ pathname: "/map", query: p.query }}
                  className="group flex items-center gap-3 hud-panel p-3 transition-colors hover:border-primary/50"
                >
                  <MapPinIcon className="size-4 shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold group-hover:text-primary">{p.name}</span>
                    {p.district && (
                      <span className="block text-xs text-muted-foreground">
                        {DISTRICT_STYLE[p.district as DistrictKey] ? tm(`districts.${DISTRICT_STYLE[p.district as DistrictKey].msg}` as never) : p.district}
                      </span>
                    )}
                  </span>
                  {p.points > 0 && (
                    <span className="font-mono text-xs text-muted-foreground">{t("where.points", { count: p.points })}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          {where.total > 0 && (
            <Link
              href={{ pathname: "/map", query: { item: item.game_id } }}
              className="inline-flex w-fit items-center gap-2 border border-primary/50 px-3 py-1.5 text-sm text-primary hover:bg-primary/10"
            >
              <MapPinIcon className="size-4" aria-hidden />
              {t("where.showAll", { count: where.total })}
            </Link>
          )}
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related" className="flex flex-col gap-3">
          <h2 id="related" className="text-lg font-semibold uppercase">{t("related")}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {related.map((r) => {
              const rs = r.rarity ? RARITY_STYLE[r.rarity] : NO_RARITY;
              const rName = itemName(r, locale);
              return (
                <li key={r.id}>
                  <Link
                    href={`/items/${r.slug}`}
                    className={cn("group flex h-full flex-col items-center gap-2 hud-panel p-3 text-center", rs.border)}
                  >
                    <GameImage
                      src={r.image_url}
                      alt={rName}
                      className="size-16 transition-transform group-hover:scale-105"
                      fallback={<Icon className="size-10 text-muted-foreground/50" aria-hidden />}
                    />
                    <span className="line-clamp-2 text-xs font-medium">{rName}</span>
                    {r.fence_max !== null && (
                      <span className="text-xs font-semibold text-primary tabular-nums">{money(r.fence_max)}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <SourcesNote>
        {item.source_url && (
          <p>
            {tc("source")}: <ExternalLink href={item.source_url}>ROB RUN Wiki</ExternalLink>
          </p>
        )}
        <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
        <p>{t("imageCredit")}</p>
        {locale === "es" && item.name_es && <p>{t("translationNote")}</p>}
      </SourcesNote>
    </article>
  );
}

export default async function ItemPage({ params }: Props) {
  const t = await getTranslations("Items");
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 md:py-14">
      <Link href="/items" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t("back")}
      </Link>
      <Suspense fallback={<SkeletonBlock className="h-96" />}>
        <ItemDetail params={params} />
      </Suspense>
    </div>
  );
}

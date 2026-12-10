"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowDownAZIcon,
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  BoxIcon,
  MapPinIcon,
  SearchIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { GameImage } from "@/components/game/game-image";
import { AuthorityLadder } from "./authority-ladder";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { compareNullable, normalize } from "@/lib/text";
import { ITEM_CATEGORIES, itemName, RARITIES, type AuthorityStep, type Item, type ItemCategory, type ItemUses, type Rarity } from "@/lib/types/items";
import { itemInGroup, type LootGroup, lootGroupName } from "@/lib/types/map";
import { cn } from "@/lib/utils";
import { CATEGORY_ICONS, NO_RARITY, RARITY_STYLE } from "./item-style";

const PAGE = 60;
type Sort = "price_desc" | "price_asc" | "name";

const SORTS: { key: Sort; icon: LucideIcon }[] = [
  { key: "price_desc", icon: ArrowDownWideNarrowIcon },
  { key: "price_asc", icon: ArrowUpNarrowWideIcon },
  { key: "name", icon: ArrowDownAZIcon },
];

export function ItemsBrowser({
  items,
  uses,
  authority,
  lootGroup,
  onClearLoot,
}: {
  items: Item[];
  uses: ItemUses;
  authority: AuthorityStep[];
  /** Tipo de botín elegido en el mapa (filtra el catálogo). */
  lootGroup?: LootGroup | null;
  onClearLoot?: () => void;
}) {
  const t = useTranslations("Items");
  const locale = useLocale();
  const format = useFormatter();
  const [query, setQuery] = useState("");
  const initialCategory = useSearchParams().get("category");
  const [category, setCategory] = useState<ItemCategory | "all">(
    ITEM_CATEGORIES.includes(initialCategory as ItemCategory) ? (initialCategory as ItemCategory) : "all",
  );
  const [rarity, setRarity] = useState<Rarity | "all">("all");
  const [sort, setSort] = useState<Sort>("price_desc");
  const [shown, setShown] = useState(PAGE);

  // Cada categoría con su número de objetos y la imagen del más caro (para la tarjeta)
  const tiles = useMemo(() => {
    const c = new Map<ItemCategory, { count: number; image: string | null; best: number }>();
    for (const i of items) {
      const cur = c.get(i.category) ?? { count: 0, image: null, best: -1 };
      cur.count++;
      if (i.image_url && (i.fence_max ?? 0) > cur.best) {
        cur.image = i.image_url;
        cur.best = i.fence_max ?? 0;
      }
      c.set(i.category, cur);
    }
    return c;
  }, [items]);

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return items
      .filter(
        (i) =>
          (lootGroup ? itemInGroup(i, lootGroup) : category === "all" || i.category === category) &&
          (rarity === "all" || i.rarity === rarity) &&
          (!q || normalize(i.name_en).includes(q) || (i.name_es && normalize(i.name_es).includes(q))),
      )
      .sort((a, b) =>
        sort === "name"
          ? itemName(a, locale).localeCompare(itemName(b, locale))
          : compareNullable(a.fence_max, b.fence_max, sort === "price_desc"),
      );
  }, [items, query, category, rarity, sort, locale, lootGroup]);

  const reset = () => setShown(PAGE);
  const showLadder = !lootGroup && category === "tattoos" && authority.length > 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Categorías: tarjetas con imagen */}
      <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:overflow-visible sm:px-0">
        <div
          className="grid w-max grid-flow-col grid-rows-2 gap-2 sm:w-auto sm:grid-flow-row sm:grid-cols-4 sm:grid-rows-none md:grid-cols-6 xl:grid-cols-8"
          role="group"
          aria-label={t("category")}
        >
          {(["all", ...ITEM_CATEGORIES.filter((c) => tiles.has(c))] as const).map((c) => {
            const Icon = c === "all" ? BoxIcon : CATEGORY_ICONS[c];
            const active = !lootGroup && category === c;
            const tile = c === "all" ? null : tiles.get(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCategory(c);
                  onClearLoot?.();
                  reset();
                }}
                className={cn(
                  "group relative flex h-20 w-28 flex-col justify-end overflow-hidden border p-2 text-left transition-colors sm:w-auto",
                  active ? "border-primary bg-primary/15" : "bg-card/60 hover:border-primary/50",
                )}
              >
                {tile?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- iconos propios ya optimizados
                  <img
                    src={tile.image}
                    alt=""
                    loading="lazy"
                    className="absolute -top-1 -right-2 size-16 object-contain opacity-70 transition-transform group-hover:scale-110"
                  />
                ) : (
                  <Icon className="absolute top-2 right-2 size-6 text-muted-foreground/40" aria-hidden />
                )}
                <span className={cn("relative font-mono text-[10px]", active ? "text-primary" : "text-muted-foreground")}>
                  {c === "all" ? items.length : tile?.count}
                </span>
                <span className="relative flex items-center gap-1 font-heading text-xs leading-tight font-bold tracking-wide uppercase">
                  <Icon className={cn("size-3 shrink-0", active && "text-primary")} aria-hidden />
                  <span className="line-clamp-2">{c === "all" ? t("allCategories") : t(`categories.${c}`)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {lootGroup && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">{t("map.filteringBy")}</span>
          <button
            type="button"
            onClick={onClearLoot}
            className="inline-flex items-center gap-1.5 border border-primary bg-primary/15 px-2.5 py-1 text-primary"
          >
            {lootGroupName(lootGroup, locale)}
            <XIcon className="size-3.5" aria-label={t("map.clear")} />
          </button>
        </p>
      )}

      {!showLadder && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">{t("search")}</span>
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                reset();
              }}
              placeholder={t("search")}
              className="h-10 pl-9"
            />
          </label>
          {/* Rareza: botones de color */}
          <div role="group" aria-label={t("rarity")} className="-mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {(["all", ...RARITIES] as const).map((r) => {
              const style = r === "all" ? null : RARITY_STYLE[r];
              const active = rarity === r;
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setRarity(r);
                    reset();
                  }}
                  className={cn(
                    "flex h-10 shrink-0 items-center gap-1.5 border px-3 text-xs font-medium transition-colors",
                    active ? "border-primary bg-primary/15 text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {style && <span className={cn("size-2 rounded-full", style.dot)} aria-hidden />}
                  {r === "all" ? t("allRarities") : t(`rarities.${r}`)}
                </button>
              );
            })}
          </div>
          {/* Orden: iconos */}
          <div role="group" aria-label={t("sortBy")} className="flex shrink-0 border">
            {SORTS.map(({ key, icon: Icon }) => (
              <button
                key={key}
                type="button"
                aria-pressed={sort === key}
                onClick={() => setSort(key)}
                title={t(key === "price_desc" ? "sortPriceDesc" : key === "price_asc" ? "sortPriceAsc" : "sortName")}
                className={cn(
                  "grid h-10 w-11 place-items-center transition-colors",
                  sort === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                <span className="sr-only">
                  {t(key === "price_desc" ? "sortPriceDesc" : key === "price_asc" ? "sortPriceAsc" : "sortName")}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {!showLadder && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {t("count", { count: visible.length })}
        </p>
      )}

      {showLadder ? (

        <AuthorityLadder steps={authority} items={items} />
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("noResults")}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {visible.slice(0, shown).map((item) => {
            const style = item.rarity ? RARITY_STYLE[item.rarity] : NO_RARITY;
            const Icon = CATEGORY_ICONS[item.category];
            const name = itemName(item, locale);
            return (
              <li key={item.id}>
                <Link
                  href={`/items/${item.slug}`}
                  className={cn(
                    "group flex h-full flex-col overflow-hidden hud-panel transition-all hover:-translate-y-0.5",
                    style.border,
                  )}
                >
                  <div
                    className={cn(
                      "relative flex aspect-[4/3] items-center justify-center bg-gradient-to-b to-transparent p-3",
                      style.glow,
                    )}
                  >
                    <GameImage
                      src={item.image_url}
                      alt={name}
                      className="size-full max-h-28 transition-transform group-hover:scale-105"
                      fallback={<Icon className="size-10 text-muted-foreground/50" aria-hidden />}
                    />
                    {item.rarity && (
                      <span
                        className={cn(
                          "absolute top-2 left-2 inline-flex items-center gap-1 font-heading font-semibold tracking-wider uppercase bg-background/70 px-1.5 py-0.5 text-[0.65rem] font-medium backdrop-blur",
                          style.text,
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full", style.dot)} aria-hidden />
                        {t(`rarities.${item.rarity}`)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <p className="line-clamp-2 text-sm leading-tight font-semibold">{name}</p>
                    {item.level !== null && (
                      <p className="w-fit border border-primary/40 px-1.5 font-mono text-[10px] text-primary uppercase">
                        {t("level", { n: item.level })}
                      </p>
                    )}
                    <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Icon className="size-3" aria-hidden />
                      {t(`categories.${item.category}`)}
                    </p>
                    <p className="mt-auto pt-1 text-sm font-bold text-primary tabular-nums">
                      {item.fence_max === null ? (
                        <span className="text-xs font-normal text-muted-foreground">{t("noFencePrice")}</span>
                      ) : (
                        t("upTo", { value: format.number(item.fence_max) })
                      )}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {!lootGroup && (category === "keys" || category === "break_in" || category === "tools") && (
        <KeyLocations items={visible.filter((i) => (uses[i.game_id]?.length ?? 0) > 0)} uses={uses} />
      )}

      {!showLadder && shown < visible.length && (
        <button
          type="button"
          onClick={() => setShown((s) => s + PAGE)}
          className="mx-auto font-heading font-semibold tracking-wider uppercase border px-5 py-2 text-sm transition-colors hover:border-primary/60 hover:text-primary"
        >
          {t("showMore", { count: Math.min(PAGE, visible.length - shown) })}
        </button>
      )}
    </div>
  );
}

/** Cada llave o herramienta, una tarjeta por robo donde se usa (como en el juego). */
function KeyLocations({ items, uses }: { items: Item[]; uses: ItemUses }) {
  const t = useTranslations("Items");
  const locale = useLocale();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="by-location" className="flex flex-col gap-4">
      <div>
        <h2 id="by-location" className="flex items-center gap-3 font-display text-3xl font-black uppercase">
          <span aria-hidden className="hazard h-3 w-8" />
          {t("byLocation")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("byLocationHint")}</p>
      </div>
      {items.map((item) => {
        const style = item.rarity ? RARITY_STYLE[item.rarity] : NO_RARITY;
        const name = itemName(item, locale);
        const list = uses[item.game_id] ?? [];
        return (
          <div key={item.id} className="flex flex-col gap-2">
            <p className="hud-label text-foreground">
              {name} · {t("usedIn", { count: list.length })}
            </p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {list.map((h) => (
                <li key={h.slug}>
                  <Link
                    href={{ pathname: "/heists", hash: h.slug }}
                    className={cn("group flex h-full items-center gap-3 hud-panel p-3 transition-colors hover:border-primary/50", style.border)}
                  >
                    <GameImage src={item.image_url} alt="" className="size-12 shrink-0" fallback={<BoxIcon className="size-8 text-muted-foreground/50" aria-hidden />} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{name}</span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary">
                        <MapPinIcon className="size-3 shrink-0" aria-hidden />
                        <span className="truncate">{(locale === "es" && h.name_es) || h.name_en}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

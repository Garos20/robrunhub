"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { BoxIcon, MapPinIcon, SearchIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { GameImage } from "@/components/game/game-image";
import { AuthorityLadder } from "./authority-ladder";
import { Link } from "@/i18n/navigation";
import { compareNullable, normalize } from "@/lib/text";
import { ITEM_CATEGORIES, itemName, RARITIES, type AuthorityStep, type Item, type ItemCategory, type ItemUses, type Rarity } from "@/lib/types/items";
import { cn } from "@/lib/utils";
import { CATEGORY_ICONS, NO_RARITY, RARITY_STYLE } from "./item-style";

const PAGE = 60;
type Sort = "price_desc" | "price_asc" | "name";
const SORTS: Sort[] = ["price_desc", "price_asc", "name"];
const SORT_LABEL = { price_desc: "sortPriceDesc", price_asc: "sortPriceAsc", name: "sortName" } as const;

/** Botón de texto con subrayado ámbar cuando está activo (pestañas, rarezas, orden). */
function TextTab({
  active,
  onClick,
  children,
  className,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "-mb-px shrink-0 border-b-2 pb-3 transition-colors",
        active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function ItemsBrowser({ items, uses, authority }: { items: Item[]; uses: ItemUses; authority: AuthorityStep[] }) {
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

  // Número de objetos por categoría (las categorías con más objetos, primero)
  const counts = useMemo(() => {
    const c = new Map<ItemCategory, number>();
    for (const i of items) c.set(i.category, (c.get(i.category) ?? 0) + 1);
    return c;
  }, [items]);
  const categories = useMemo(
    () => ITEM_CATEGORIES.filter((c) => counts.has(c)).sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0)),
    [counts],
  );

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return items
      .filter(
        (i) =>
          (category === "all" || i.category === category) &&
          (rarity === "all" || i.rarity === rarity) &&
          (!q || normalize(i.name_en).includes(q) || (i.name_es && normalize(i.name_es).includes(q))),
      )
      .sort((a, b) =>
        sort === "name"
          ? itemName(a, locale).localeCompare(itemName(b, locale))
          : compareNullable(a.fence_max, b.fence_max, sort === "price_desc"),
      );
  }, [items, query, category, rarity, sort, locale]);

  const reset = () => setShown(PAGE);
  const showLadder = category === "tattoos" && authority.length > 0;

  return (
    <div className="flex flex-col gap-8">
      {/* Categorías: pestañas tipográficas con su número */}
      <div
        role="group"
        aria-label={t("category")}
        className="-mx-4 flex gap-9 overflow-x-auto border-b px-4 [mask-image:linear-gradient(90deg,black_92%,transparent)] [scrollbar-width:none] sm:mx-0 sm:px-0"
      >
        {(["all", ...categories] as const).map((c) => (
          <TextTab
            key={c}
            active={category === c}
            onClick={() => {
              setCategory(c);
              reset();
            }}
            className="font-heading text-xl font-semibold tracking-wide uppercase"
          >
            {c === "all" ? t("allCategories") : t(`categories.${c}`)}
            <sup className="ml-1 font-mono text-[10px] font-normal text-muted-foreground">
              {c === "all" ? items.length : counts.get(c)}
            </sup>
          </TextTab>
        ))}
      </div>

      {!showLadder && (
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:gap-10">
          <label className="flex flex-1 items-center gap-3 border-b border-foreground/30 pb-3 focus-within:border-primary">
            <span className="sr-only">{t("search")}</span>
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <input
              type="text"
              enterKeyHint="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                reset();
              }}
              placeholder={t("search")}
              className="w-full bg-transparent text-lg outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div role="group" aria-label={t("rarity")} className="-mx-4 flex gap-6 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {(["all", ...RARITIES] as const).map((r) => (
              <TextTab
                key={r}
                active={rarity === r}
                onClick={() => {
                  setRarity(r);
                  reset();
                }}
                className="eyebrow flex items-center gap-2"
              >
                {r !== "all" && <span className={cn("size-1.5 rounded-full", RARITY_STYLE[r].dot)} aria-hidden />}
                {r === "all" ? t("allRarities") : t(`rarities.${r}`)}
              </TextTab>
            ))}
          </div>
          <div role="group" aria-label={t("sortBy")} className="flex shrink-0 gap-6">
            {SORTS.map((key) => (
              <TextTab key={key} active={sort === key} onClick={() => setSort(key)} className="eyebrow">
                {t(SORT_LABEL[key])}
              </TextTab>
            ))}
          </div>
        </div>
      )}

      {!showLadder && (
        <p className="font-mono text-xs text-muted-foreground" aria-live="polite">
          {t("count", { count: visible.length })}
        </p>
      )}

      {showLadder ? (
        <AuthorityLadder steps={authority} items={items} />
      ) : visible.length === 0 ? (
        <p className="voice py-16 text-center text-3xl text-muted-foreground">{t("noResults")}</p>
      ) : (
        // Catálogo de subasta: rejilla de líneas finas, sin tarjetas
        <ul className="grid grid-cols-2 border-t border-l sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {visible.slice(0, shown).map((item, index) => {
            const style = item.rarity ? RARITY_STYLE[item.rarity] : NO_RARITY;
            const Icon = CATEGORY_ICONS[item.category];
            const name = itemName(item, locale);
            return (
              <li key={item.id} className="border-r border-b">
                <Link href={`/items/${item.slug}`} className="group relative flex h-full flex-col gap-1 p-4 md:p-5">
                  {/* Fondo del color de la rareza, como en el juego */}
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute inset-0 bg-gradient-to-b via-transparent via-75% to-transparent transition-[filter] duration-500 group-hover:brightness-150",
                      style.glow,
                    )}
                  />
                  <span aria-hidden className={cn("pointer-events-none absolute inset-0 border", item.rarity ? style.border : "border-transparent")} />
                  <span className="relative flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                    {item.rarity ? (
                      <span className={cn("eyebrow inline-flex items-center gap-1.5 bg-background/70 px-1.5 py-0.5 text-[0.6rem] backdrop-blur", style.text)}>
                        <span className={cn("size-1.5 rounded-full", style.dot)} aria-hidden />
                        {t(`rarities.${item.rarity}`)}
                      </span>
                    ) : (
                      <span>{String(index + 1).padStart(3, "0")}</span>
                    )}
                    {item.level !== null && <span className="text-primary">{t("level", { n: item.level })}</span>}
                  </span>
                  <GameImage
                    src={item.image_url}
                    alt={name}
                    className="relative mx-auto my-3 size-28 drop-shadow-[0_14px_18px_rgba(0,0,0,0.6)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105 md:size-32"
                    fallback={<Icon className="relative mx-auto my-10 size-10 text-muted-foreground/40" aria-hidden />}
                  />
                  <p className="relative mt-auto line-clamp-2 text-[0.95rem] leading-snug group-hover:text-primary">{name}</p>
                  <p className="relative eyebrow text-[0.62rem]">{t(`categories.${item.category}`)}</p>
                  <p className="relative mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                    {item.fence_max === null
                      ? t("noFencePrice")
                      : item.fence_min !== null && item.fence_min !== item.fence_max
                        ? `${format.number(item.fence_min)} – ${format.number(item.fence_max)} $`
                        : `${format.number(item.fence_max)} $`}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {(category === "keys" || category === "break_in" || category === "tools") && (
        <KeyLocations items={visible.filter((i) => (uses[i.game_id]?.length ?? 0) > 0)} uses={uses} />
      )}

      {!showLadder && shown < visible.length && (
        <button
          type="button"
          onClick={() => setShown((s) => s + PAGE)}
          className="eyebrow mx-auto border-b border-foreground/40 pb-1 text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          {t("showMore", { count: Math.min(PAGE, visible.length - shown) })}
        </button>
      )}
    </div>
  );
}

/** Cada llave o herramienta, con los robos donde se usa (como en el juego). */
function KeyLocations({ items, uses }: { items: Item[]; uses: ItemUses }) {
  const t = useTranslations("Items");
  const locale = useLocale();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="by-location" className="flex flex-col gap-6 border-t pt-10">
      <div>
        <h2 id="by-location" className="font-display text-4xl font-extrabold uppercase">
          {t("byLocation")}
        </h2>
        <p className="voice mt-2 text-xl text-muted-foreground">{t("byLocationHint")}</p>
      </div>
      {items.map((item) => {
        const name = itemName(item, locale);
        const list = uses[item.game_id] ?? [];
        return (
          <div key={item.id} className="grid gap-4 border-t pt-5 md:grid-cols-[16rem_1fr]">
            <div className="flex items-center gap-3">
              <GameImage src={item.image_url} alt="" className="size-14 shrink-0" fallback={<BoxIcon className="size-8 text-muted-foreground/50" aria-hidden />} />
              <div>
                <p className="font-medium">{name}</p>
                <p className="eyebrow mt-1">{t("usedIn", { count: list.length })}</p>
              </div>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {list.map((h) => (
                <li key={h.slug}>
                  <Link
                    href={{ pathname: "/heists", hash: h.slug }}
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    <MapPinIcon className="size-3.5 shrink-0" aria-hidden />
                    {(locale === "es" && h.name_es) || h.name_en}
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

"use client";

import { useMemo, useState } from "react";
import { ArrowUpRightIcon, SearchIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { GameImage } from "@/components/game/game-image";
import { PendingValue } from "@/components/game/pending-value";
import { StatValue } from "@/components/game/stat-value";
import { Link } from "@/i18n/navigation";
import { compareNullable, normalize } from "@/lib/text";
import {
  baseMark,
  comparableStat,
  HIGHER_IS_BETTER,
  markStat,
  statMaxima,
  type MarkStat,
  type Weapon,
  type WeaponCategory,
} from "@/lib/types/game";
import { cn } from "@/lib/utils";
import { WeaponIcon } from "./weapon-icon";

const ROW_STATS: MarkStat[] = ["dps", "damage", "range_m"];
const SORTS = ["name", "dps", "damage", "range_m", "magazine"] as const;
type Sort = (typeof SORTS)[number];

function Tab({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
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

/** El armero: una fila grande por arma, con su imagen, tres cifras clave y el precio. */
export function WeaponsBrowser({ weapons }: { weapons: Weapon[] }) {
  const t = useTranslations("Weapons");
  const format = useFormatter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<WeaponCategory | "all">("all");
  const [sort, setSort] = useState<Sort>("name");
  const maxima = useMemo(() => statMaxima(weapons), [weapons]);

  const categories = useMemo(
    () => [...new Set(weapons.map((w) => w.category).filter((c): c is WeaponCategory => c !== null))],
    [weapons],
  );
  const counts = useMemo(() => {
    const c = new Map<WeaponCategory, number>();
    for (const w of weapons) if (w.category) c.set(w.category, (c.get(w.category) ?? 0) + 1);
    return c;
  }, [weapons]);

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return weapons
      .filter((w) => (category === "all" || w.category === category) && (!q || normalize(w.name_en).includes(q)))
      .sort((a, b) => {
        if (sort === "name") return a.name_en.localeCompare(b.name_en);
        const ma = baseMark(a), mb = baseMark(b);
        return compareNullable(ma && comparableStat(a, ma, sort), mb && comparableStat(b, mb, sort), HIGHER_IS_BETTER[sort]);
      });
  }, [weapons, query, category, sort]);

  return (
    <div className="flex flex-col gap-8">
      <div
        role="group"
        aria-label={t("category")}
        className="-mx-4 flex gap-9 overflow-x-auto border-b px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
      >
        {(["all", ...categories] as const).map((c) => (
          <Tab
            key={c}
            active={category === c}
            onClick={() => setCategory(c)}
            className="font-heading text-xl font-semibold tracking-wide uppercase"
          >
            {c === "all" ? t("allCategories") : t(`categories.${c}`)}
            <sup className="ml-1 font-mono text-[10px] font-normal text-muted-foreground">
              {c === "all" ? weapons.length : counts.get(c)}
            </sup>
          </Tab>
        ))}
      </div>

      <div className="flex flex-col gap-6 md:flex-row md:items-end md:gap-10">
        <label className="flex flex-1 items-center gap-3 border-b border-foreground/30 pb-3 focus-within:border-primary">
          <span className="sr-only">{t("search")}</span>
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            type="text"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            className="w-full bg-transparent text-lg outline-none placeholder:text-muted-foreground"
          />
        </label>
        <div role="group" aria-label={t("sortBy")} className="-mx-4 flex gap-6 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <span className="eyebrow shrink-0 pb-3 text-muted-foreground/60">{t("sortBy")}</span>
          {SORTS.map((s) => (
            <Tab key={s} active={sort === s} onClick={() => setSort(s)} className="eyebrow">
              {s === "name" ? t("sortName") : t(`statLabels.${s}`)}
            </Tab>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="voice py-16 text-center text-3xl text-muted-foreground">{t("noResults")}</p>
      ) : (
        <ul className="border-t">
          {visible.map((w, index) => {
            const mark = baseMark(w);
            return (
              <li key={w.id} className="border-b">
                <Link
                  href={`/weapons/${w.slug}`}
                  className="group grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-5 gap-y-4 py-6 transition-colors hover:bg-white/[0.02] sm:grid-cols-[8rem_minmax(0,1fr)] lg:grid-cols-[2.5rem_10rem_minmax(0,1.2fr)_repeat(3,minmax(0,0.55fr))_8.5rem_1.25rem] lg:gap-x-8 lg:py-7"
                >
                  <span className="hidden font-mono text-xs text-muted-foreground lg:block">{String(index + 1).padStart(2, "0")}</span>
                  <GameImage
                    src={w.image_url}
                    alt={w.name_en}
                    className="h-16 w-full opacity-85 transition-all duration-500 group-hover:scale-110 group-hover:opacity-100 sm:h-24"
                    fallback={<WeaponIcon category={w.category} className="h-8 w-full text-muted-foreground group-hover:text-primary" />}
                  />
                  <span className="min-w-0">
                    <span className="eyebrow block">
                      {w.category ? t(`categories.${w.category}`) : <PendingValue />}
                      {w.beginner_pick && <span className="ml-3 text-primary">{t("beginnerPick")}</span>}
                      {w.loot_only && <span className="ml-3">{t("lootOnly")}</span>}
                    </span>
                    <span className="mt-1.5 block truncate font-display text-4xl leading-none font-extrabold uppercase transition-colors group-hover:text-primary md:text-5xl">
                      {w.name_en}
                    </span>
                  </span>
                  {/* Cifras: debajo del nombre en móvil, en columnas en escritorio */}
                  <span className="col-span-2 grid grid-cols-4 gap-4 sm:col-start-2 sm:col-span-1 lg:contents">
                    {ROW_STATS.map((s) => {
                      const value = mark ? comparableStat(w, mark, s) : null;
                      const pct = value === null || maxima[s] <= 0 ? 0 : Math.min(100, (value / maxima[s]) * 100);
                      return (
                        <span key={s} className="min-w-0">
                          <span className="eyebrow block text-[0.62rem]">{t(`statLabels.${s}`)}</span>
                          <span className="mt-1 block font-display text-2xl leading-none font-bold md:text-3xl">
                            {mark ? <StatValue stat={s} value={markStat(w, mark, s)} pellets={w.pellets} /> : <PendingValue />}
                          </span>
                          <span className="mt-2 block h-px bg-white/10">
                            <span className="block h-px bg-primary/80" style={{ width: `${pct.toFixed(2)}%` }} />
                          </span>
                        </span>
                      );
                    })}
                    <span className="min-w-0 lg:text-right">
                      <span className="eyebrow block text-[0.62rem]">{t("hero.price")}</span>
                      <span className="mt-1 block font-mono text-sm tabular-nums md:text-base">
                        {w.loot_only ? (
                          <span className="text-muted-foreground">{t("lootOnly")}</span>
                        ) : w.buy_price === null ? (
                          <PendingValue />
                        ) : (
                          <>
                            {format.number(w.buy_price)} <span className="text-primary">$</span>
                          </>
                        )}
                      </span>
                    </span>
                  </span>
                  <ArrowUpRightIcon
                    className="hidden size-5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary lg:block"
                    aria-hidden
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

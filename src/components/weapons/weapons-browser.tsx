"use client";

import { useMemo, useState } from "react";
import { SearchIcon, SparklesIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { PendingValue } from "@/components/game/pending-value";
import { StatBar } from "@/components/game/stat-bar";
import { StatValue } from "@/components/game/stat-value";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Link } from "@/i18n/navigation";
import { compareNullable, normalize } from "@/lib/text";
import {
  baseMark,
  comparableStat,
  HIGHER_IS_BETTER,
  MARK_STATS,
  markStat,
  statMaxima,
  type MarkStat,
  type Weapon,
  type WeaponCategory,
} from "@/lib/types/game";
import { cn } from "@/lib/utils";
import { WeaponIcon } from "./weapon-icon";
import { GameImage } from "@/components/game/game-image";

const CARD_STATS: MarkStat[] = ["dps", "damage", "range_m"];

export function WeaponsBrowser({ weapons }: { weapons: Weapon[] }) {
  const t = useTranslations("Weapons");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<WeaponCategory | "all">("all");
  const [sort, setSort] = useState<MarkStat | "name">("name");
  const maxima = useMemo(() => statMaxima(weapons), [weapons]);

  // Solo los tipos que existen en los datos, en orden de aparición.
  const categories = useMemo(
    () => [...new Set(weapons.map((w) => w.category).filter((c): c is WeaponCategory => c !== null))],
    [weapons],
  );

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
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("category")}>
        {(["all", ...categories] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={cn(
              "font-heading font-semibold tracking-wider uppercase border px-3 py-1 text-sm transition-colors",
              category === c
                ? "border-primary bg-primary text-primary-foreground"
                : "text-muted-foreground hover:border-primary/50 hover:text-foreground",
            )}
          >
            {c === "all" ? t("allCategories") : t(`categories.${c}`)}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="relative">
          <span className="sr-only">{t("search")}</span>
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            className="h-9 pl-9"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="shrink-0 text-muted-foreground">{t("sortBy")}</span>
          <NativeSelect
            value={sort}
            onChange={(e) => setSort(e.target.value as MarkStat | "name")}
            className="flex-1 sm:w-44"
          >
            <option value="name">{t("sortName")}</option>
            {MARK_STATS.map((s) => (
              <option key={s} value={s}>
                {t(`statLabels.${s}`)}
              </option>
            ))}
          </NativeSelect>
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t("noResults")}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((w) => {
            const mark = baseMark(w);
            return (
              <li key={w.id}>
                <Link
                  href={`/weapons/${w.slug}`}
                  className="group flex h-full flex-col overflow-hidden hud-panel transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
                >
                  <div className="relative flex h-32 items-center justify-center bg-gradient-to-br from-accent/70 via-card to-card">
                    <GameImage
                      src={w.image_url}
                      alt={w.name_en}
                      className="size-32 transition-transform duration-300 group-hover:scale-110"
                      fallback={
                        <WeaponIcon
                          category={w.category}
                          className="h-12 w-32 text-muted-foreground transition-colors group-hover:text-primary"
                        />
                      }
                    />
                    <div className="absolute top-2.5 right-2.5">
                      {w.beginner_pick ? (
                        <span className="inline-flex items-center gap-1 font-heading font-semibold tracking-wider uppercase bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                          <SparklesIcon className="size-3" aria-hidden />
                          {t("beginnerPick")}
                        </span>
                      ) : w.loot_only ? (
                        <span className="font-heading font-semibold tracking-wider uppercase border bg-background/70 px-2 py-0.5 text-xs text-muted-foreground">
                          {t("lootOnly")}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-heading text-xl tracking-wide uppercase">{w.name_en}</p>
                      <p className="text-xs text-muted-foreground">
                        {w.category ? t(`categories.${w.category}`) : <PendingValue />}
                      </p>
                    </div>
                    <div className="mt-auto flex flex-col gap-2.5">
                      {CARD_STATS.map((s) => (
                        <StatBar
                          key={s}
                          label={t(`statLabels.${s}`)}
                          value={mark ? comparableStat(w, mark, s) : null}
                          max={maxima[s]}
                        >
                          {mark ? <StatValue stat={s} value={markStat(w, mark, s)} pellets={w.pellets} /> : <PendingValue />}
                        </StatBar>
                      ))}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

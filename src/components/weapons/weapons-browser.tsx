"use client";

import { useMemo, useState } from "react";
import { SearchIcon, SparklesIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { PendingValue } from "@/components/game/pending-value";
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
  type MarkStat,
  type Weapon,
  type WeaponCategory,
} from "@/lib/types/game";
import { cn } from "@/lib/utils";

const CARD_STATS: MarkStat[] = ["dps", "damage", "range_m"];

export function WeaponsBrowser({ weapons }: { weapons: Weapon[] }) {
  const t = useTranslations("Weapons");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<WeaponCategory | "all">("all");
  const [sort, setSort] = useState<MarkStat | "name">("name");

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
              "rounded-full border px-3 py-1 text-sm transition-colors",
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
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((w) => {
            const mark = baseMark(w);
            return (
              <li key={w.id}>
                <Link
                  href={`/weapons/${w.slug}`}
                  className="flex h-full flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading text-lg tracking-wide uppercase">{w.name_en}</p>
                      <p className="text-xs text-muted-foreground">
                        {w.category ? t(`categories.${w.category}`) : <PendingValue />}
                      </p>
                    </div>
                    {w.beginner_pick ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                        <SparklesIcon className="size-3" aria-hidden />
                        {t("beginnerPick")}
                      </span>
                    ) : w.loot_only ? (
                      <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                        {t("lootOnly")}
                      </span>
                    ) : null}
                  </div>
                  <dl className="mt-auto grid grid-cols-3 gap-2 border-t pt-3 text-sm">
                    {CARD_STATS.map((s) => (
                      <div key={s}>
                        <dt className="text-xs text-muted-foreground">{t(`statLabels.${s}`)}</dt>
                        <dd className="mt-0.5 font-medium">
                          {mark ? <StatValue stat={s} value={markStat(w, mark, s)} pellets={w.pellets} /> : <PendingValue />}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

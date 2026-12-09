"use client";

import { useMemo, useState } from "react";
import { SearchIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { PendingValue } from "@/components/game/pending-value";
import { StatValue } from "@/components/game/stat-value";
import { StatusBadge } from "@/components/game/status-badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Link } from "@/i18n/navigation";
import { compareNullable, normalize } from "@/lib/text";
import {
  HIGHER_IS_BETTER,
  localized,
  WEAPON_CATEGORIES,
  WEAPON_STATS,
  type Weapon,
  type WeaponCategory,
  type WeaponStat,
} from "@/lib/types/game";

const CARD_STATS: WeaponStat[] = ["damage", "fire_rate", "magazine_size"];

export function WeaponsBrowser({ weapons }: { weapons: Weapon[] }) {
  const t = useTranslations("Weapons");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<WeaponCategory | "all">("all");
  const [sort, setSort] = useState<WeaponStat | "name">("name");

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    const list = weapons.filter((w) => {
      if (category !== "all" && w.category !== category) return false;
      if (!q) return true;
      return [w.name_en, w.name_es ?? ""].some((n) => normalize(n).includes(q));
    });
    return list.sort((a, b) =>
      sort === "name"
        ? localized(a, locale).name.localeCompare(localized(b, locale).name, locale)
        : compareNullable(a[sort], b[sort], HIGHER_IS_BETTER[sort]),
    );
  }, [weapons, query, category, sort, locale]);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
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
          <span className="shrink-0 text-muted-foreground">{t("category")}</span>
          <NativeSelect
            value={category}
            onChange={(e) => setCategory(e.target.value as WeaponCategory | "all")}
            className="flex-1 sm:w-40"
          >
            <option value="all">{t("allCategories")}</option>
            {WEAPON_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`categories.${c}`)}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="shrink-0 text-muted-foreground">{t("sortBy")}</span>
          <NativeSelect
            value={sort}
            onChange={(e) => setSort(e.target.value as WeaponStat | "name")}
            className="flex-1 sm:w-40"
          >
            <option value="name">{t("sortName")}</option>
            {WEAPON_STATS.map((s) => (
              <option key={s} value={s}>
                {t(`statLabels.${s}`)}
              </option>
            ))}
          </NativeSelect>
        </label>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {t("count", { count: visible.length })}
      </p>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t("noResults")}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((w) => (
            <li key={w.id}>
              <Link
                href={`/weapons/${w.slug}`}
                className="flex h-full flex-col gap-3 rounded-xl border bg-card p-5 transition-colors hover:border-primary/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-heading text-lg tracking-wide uppercase">
                      {localized(w, locale).name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {w.category ? t(`categories.${w.category}`) : <PendingValue />}
                    </p>
                  </div>
                  <StatusBadge status={w.status} />
                </div>
                <dl className="mt-auto grid grid-cols-3 gap-2 border-t pt-3 text-sm">
                  {CARD_STATS.map((s) => (
                    <div key={s}>
                      <dt className="text-xs text-muted-foreground">{t(`statLabels.${s}`)}</dt>
                      <dd className="mt-0.5">
                        <StatValue stat={s} value={w[s]} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

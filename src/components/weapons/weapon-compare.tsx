"use client";

import { useMemo } from "react";
import { TrophyIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { StatValue } from "@/components/game/stat-value";
import { NativeSelect } from "@/components/ui/native-select";
import { usePathname, useRouter } from "@/i18n/navigation";
import { HIGHER_IS_BETTER, localized, WEAPON_STATS, type Weapon } from "@/lib/types/game";
import { cn } from "@/lib/utils";

const SLOTS = [0, 1, 2] as const;

export function WeaponCompare({ weapons }: { weapons: Weapon[] }) {
  const t = useTranslations("Compare");
  const tw = useTranslations("Weapons");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // La selección vive en la URL (?w=slug&w=slug) para poder compartirla.
  const selected = useMemo(() => {
    const slugs = searchParams.getAll("w").slice(0, 3);
    return SLOTS.map((i) => weapons.find((w) => w.slug === slugs[i]) ?? null);
  }, [searchParams, weapons]);

  function setSlot(index: number, slug: string) {
    const next = selected.map((w) => w?.slug ?? "");
    next[index] = slug;
    const w = next.filter(Boolean);
    router.replace({ pathname, query: { w } }, { scroll: false });
  }

  const chosen = selected.filter((w): w is Weapon => w !== null);
  const sorted = useMemo(
    () => [...weapons].sort((a, b) => localized(a, locale).name.localeCompare(localized(b, locale).name, locale)),
    [weapons, locale],
  );

  // Mejor valor de cada stat entre las armas elegidas (solo si al menos dos tienen dato).
  const best = useMemo(() => {
    return Object.fromEntries(
      WEAPON_STATS.map((s) => {
        const values = chosen.map((w) => w[s]).filter((v): v is number => v !== null);
        if (values.length < 2) return [s, null];
        return [s, HIGHER_IS_BETTER[s] ? Math.max(...values) : Math.min(...values)];
      }),
    ) as Record<(typeof WEAPON_STATS)[number], number | null>;
  }, [chosen]);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {SLOTS.map((i) => (
          <label key={i} className="flex flex-col gap-1.5 text-sm">
            <span className="text-muted-foreground">{t("slot", { number: i + 1 })}</span>
            <NativeSelect value={selected[i]?.slug ?? ""} onChange={(e) => setSlot(i, e.target.value)}>
              <option value="">{i < 2 ? t("choose") : t("none")}</option>
              {sorted.map((w) => (
                <option
                  key={w.id}
                  value={w.slug}
                  disabled={selected.some((s, j) => j !== i && s?.slug === w.slug)}
                >
                  {localized(w, locale).name}
                </option>
              ))}
            </NativeSelect>
          </label>
        ))}
      </div>

      {chosen.length < 2 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t("needTwo")}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[28rem] text-sm">
            <thead>
              <tr className="border-b text-left">
                <th scope="col" className="px-4 py-3 font-medium text-muted-foreground">
                  {t("stat")}
                </th>
                {chosen.map((w) => (
                  <th key={w.id} scope="col" className="px-4 py-3 font-heading text-base tracking-wide uppercase">
                    {localized(w, locale).name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {WEAPON_STATS.map((s) => (
                <tr key={s} className="border-b last:border-0">
                  <th scope="row" className="px-4 py-3 text-left font-normal text-muted-foreground">
                    {tw(`statLabels.${s}`)}
                  </th>
                  {chosen.map((w) => {
                    const isBest = best[s] !== null && w[s] === best[s];
                    return (
                      <td key={w.id} className={cn("px-4 py-3", isBest && "bg-accent/60")}>
                        <span className="inline-flex items-center gap-1.5">
                          <StatValue stat={s} value={w[s]} />
                          {isBest && (
                            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-accent-foreground">
                              <TrophyIcon className="size-3" aria-hidden />
                              {t("best")}
                            </span>
                          )}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

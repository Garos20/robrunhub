"use client";

import { useMemo } from "react";
import { TrophyIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { StatValue } from "@/components/game/stat-value";
import { NativeSelect } from "@/components/ui/native-select";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
  comparableStat,
  HIGHER_IS_BETTER,
  MARK_STATS,
  markStat,
  sortedMarks,
  type MarkStat,
  type Weapon,
  type WeaponMark,
} from "@/lib/types/game";
import { cn } from "@/lib/utils";

const SLOTS = [0, 1, 2] as const;

type Variant = { key: string; label: string; weapon: Weapon; mark: WeaponMark };

// Cada opción es un arma en una versión concreta: «ap-scalar.mk3».
function variantsOf(weapons: Weapon[]) {
  return [...weapons]
    .sort((a, b) => a.name_en.localeCompare(b.name_en))
    .flatMap((w) =>
      sortedMarks(w).map((m) => ({ key: `${w.slug}.mk${m.mark}`, label: `${w.name_en} Mk${m.mark}`, weapon: w, mark: m })),
    );
}

export function WeaponCompare({ weapons }: { weapons: Weapon[] }) {
  const t = useTranslations("Compare");
  const tw = useTranslations("Weapons");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const variants = useMemo(() => variantsOf(weapons), [weapons]);

  // La selección vive en la URL (?w=…) para poder compartirla. «slug» sin versión = la primera.
  const selected = useMemo(() => {
    const keys = searchParams.getAll("w").slice(0, 3);
    return SLOTS.map((i) => {
      const key = keys[i];
      if (!key) return null;
      return variants.find((v) => v.key === key) ?? variants.find((v) => v.weapon.slug === key) ?? null;
    });
  }, [searchParams, variants]);

  function setSlot(index: number, key: string) {
    const next = selected.map((v) => v?.key ?? "");
    next[index] = key;
    router.replace({ pathname, query: { w: next.filter(Boolean) } }, { scroll: false });
  }

  const chosen = selected.filter((v): v is Variant => v !== null);

  // Mejor valor de cada estadística (solo si al menos dos tienen dato).
  const best = useMemo(() => {
    const out = {} as Record<MarkStat, number | null>;
    for (const s of MARK_STATS) {
      const values = chosen.map((v) => comparableStat(v.weapon, v.mark, s)).filter((x): x is number => x !== null);
      out[s] = values.length < 2 ? null : HIGHER_IS_BETTER[s] ? Math.max(...values) : Math.min(...values);
    }
    return out;
  }, [chosen]);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {SLOTS.map((i) => (
          <label key={i} className="flex flex-col gap-1.5 text-sm">
            <span className="text-muted-foreground">{t("slot", { number: i + 1 })}</span>
            <NativeSelect value={selected[i]?.key ?? ""} onChange={(e) => setSlot(i, e.target.value)}>
              <option value="">{i < 2 ? t("choose") : t("none")}</option>
              {weapons.length > 0 &&
                [...new Set(variants.map((v) => v.weapon.slug))].map((slug) => {
                  const group = variants.filter((v) => v.weapon.slug === slug);
                  return (
                    <optgroup key={slug} label={group[0].weapon.name_en}>
                      {group.map((v) => (
                        <option
                          key={v.key}
                          value={v.key}
                          disabled={selected.some((s, j) => j !== i && s?.key === v.key)}
                        >
                          {v.label}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
            </NativeSelect>
          </label>
        ))}
      </div>

      {chosen.length < 2 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("needTwo")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[28rem] text-sm">
            <thead>
              <tr className="border-b text-left">
                <th scope="col" className="px-4 py-3 font-medium text-muted-foreground">
                  {t("stat")}
                </th>
                {chosen.map((v) => (
                  <th key={v.key} scope="col" className="px-4 py-3">
                    <Link
                      href={`/weapons/${v.weapon.slug}`}
                      className="font-heading text-base tracking-wide uppercase hover:text-primary"
                    >
                      {v.label}
                    </Link>
                    <span className="block text-xs font-normal text-muted-foreground">
                      {v.weapon.category ? tw(`categories.${v.weapon.category}`) : ""}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MARK_STATS.map((s) => (
                <tr key={s} className="border-b last:border-0">
                  <th scope="row" className="px-4 py-3 text-left font-normal text-muted-foreground">
                    {tw(`statLabels.${s}`)}
                  </th>
                  {chosen.map((v) => {
                    const value = v.weapon.loot_only && s === "research_cost" ? null : markStat(v.weapon, v.mark, s);
                    const isBest = value !== null && best[s] !== null && comparableStat(v.weapon, v.mark, s) === best[s];
                    return (
                      <td key={v.key} className={cn("px-4 py-3", isBest && "bg-accent/60")}>
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          {v.weapon.loot_only && s === "research_cost" ? (
                            <span className="text-muted-foreground">{tw("lootOnly")}</span>
                          ) : (
                            <StatValue stat={s} value={value} pellets={v.weapon.pellets} />
                          )}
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

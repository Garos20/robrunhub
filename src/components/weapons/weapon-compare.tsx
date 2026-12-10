"use client";

import { useMemo, useState } from "react";
import { PlusIcon, SparklesIcon, TrophyIcon, XIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { StatBar } from "@/components/game/stat-bar";
import { StatValue } from "@/components/game/stat-value";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
  baseMark,
  comparableStat,
  HIGHER_IS_BETTER,
  MARK_STATS,
  markStat,
  sortedMarks,
  statMaxima,
  type MarkStat,
  type Weapon,
  type WeaponCategory,
  type WeaponMark,
} from "@/lib/types/game";
import { cn } from "@/lib/utils";
import { WeaponIcon } from "./weapon-icon";
import { GameImage } from "@/components/game/game-image";

const SLOTS = [0, 1, 2] as const;
const SLOT_COLORS = ["var(--slot-1)", "var(--slot-2)", "var(--slot-3)"];

// Comparaciones de ejemplo (solo nombres de armas: los números salen de la base de datos).
const PRESETS = [
  { id: "starter", keys: ["dp-9.mk1", "kl-545.mk1", "mc-10.mk1"] },
  { id: "endgame", keys: ["sr-reaper.mk3", "ap-scalar.mk3", "rc-556.mk3"] },
  { id: "shotguns", keys: ["harris-500.mk1", "ordr-12.mk1", "tag-12k.mk1"] },
  { id: "longRange", keys: ["drm-14.mk3", "sr-reaper.mk3", "rc-556.mk3"] },
] as const;

type Variant = { key: string; weapon: Weapon; mark: WeaponMark };

const keyOf = (w: Weapon, m: WeaponMark) => `${w.slug}.mk${m.mark}`;

export function WeaponCompare({ weapons }: { weapons: Weapon[] }) {
  const t = useTranslations("Compare");
  const tw = useTranslations("Weapons");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState<WeaponCategory | "all">("all");

  const sorted = useMemo(() => [...weapons].sort((a, b) => a.name_en.localeCompare(b.name_en)), [weapons]);
  const maxima = useMemo(() => statMaxima(weapons), [weapons]);
  const categories = useMemo(
    () => [...new Set(sorted.map((w) => w.category).filter((c): c is WeaponCategory => c !== null))],
    [sorted],
  );

  // La selección vive en la URL (?w=slug.mk2) para poder compartirla. «slug» sin versión = la primera.
  const selected = useMemo<(Variant | null)[]>(() => {
    const keys = searchParams.getAll("w").slice(0, 3);
    return SLOTS.map((i) => {
      const [slug, mk] = (keys[i] ?? "").split(".mk");
      const weapon = weapons.find((w) => w.slug === slug);
      if (!weapon) return null;
      const mark = weapon.weapon_marks.find((m) => String(m.mark) === mk) ?? baseMark(weapon);
      return mark ? { key: keyOf(weapon, mark), weapon, mark } : null;
    });
  }, [searchParams, weapons]);

  function setKeys(keys: string[]) {
    router.replace({ pathname, query: { w: keys } }, { scroll: false });
  }
  // Los huecos vacíos siempre al final; la misma arma no se repite.
  const chosen = selected.filter(
    (v, i): v is Variant => v !== null && selected.findIndex((o) => o?.weapon.id === v.weapon.id) === i,
  );
  const currentKeys = chosen.map((v) => v.key);

  function toggle(weapon: Weapon) {
    const index = chosen.findIndex((v) => v.weapon.id === weapon.id);
    if (index >= 0) return setKeys(currentKeys.filter((_, i) => i !== index));
    const mark = baseMark(weapon);
    if (currentKeys.length >= 3 || !mark) return;
    setKeys([...currentKeys, keyOf(weapon, mark)]);
  }

  function setMark(index: number, mark: WeaponMark) {
    const v = chosen[index];
    if (!v) return;
    setKeys(currentKeys.map((k, i) => (i === index ? keyOf(v.weapon, mark) : k)));
  }
  const isFull = chosen.length >= 3;

  const best = (() => {
    const out = {} as Record<MarkStat, number | null>;
    for (const s of MARK_STATS) {
      const values = chosen.map((v) => comparableStat(v.weapon, v.mark, s)).filter((x): x is number => x !== null);
      out[s] = values.length < 2 ? null : HIGHER_IS_BETTER[s] ? Math.max(...values) : Math.min(...values);
    }
    return out;
  })();

  const isBest = (v: Variant, s: MarkStat) => {
    const value = comparableStat(v.weapon, v.mark, s);
    return value !== null && best[s] !== null && value === best[s] && !(v.weapon.loot_only && s === "research_cost");
  };
  const wins = chosen.map((v) => MARK_STATS.filter((s) => isBest(v, s)).length);
  const topWins = Math.max(0, ...wins);

  return (
    <div className="flex flex-col gap-8">
      {/* Huecos seleccionados: también hacen de leyenda (color + número) */}
      <div className="grid gap-3 sm:grid-cols-3">
        {SLOTS.map((i) => {
          const v = chosen[i];
          const color = SLOT_COLORS[i];
          if (!v) {
            return (
              <a
                key={`empty-${i}`}
                href="#weapon-picker"
                className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed sm:min-h-36 text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
              >
                <span className="flex size-9 items-center justify-center rounded-full border-2 border-dashed">
                  <PlusIcon className="size-4" aria-hidden />
                </span>
                {t("addWeapon")}
              </a>
            );
          }
          const marks = sortedMarks(v.weapon);
          return (
            <div
              key={v.weapon.id}
              className="relative flex flex-col gap-2 overflow-hidden hud-panel p-4 sm:min-h-36 sm:gap-3"
              style={{ boxShadow: `inset 0 3px 0 ${color}` }}
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full opacity-15 blur-2xl"
                style={{ backgroundColor: color }}
              />
              <div className="flex items-start justify-between gap-2">
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: color }}
                >
                  {i + 1}
                </span>
                <button
                  type="button"
                  onClick={() => toggle(v.weapon)}
                  className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={t("remove", { name: v.weapon.name_en })}
                >
                  <XIcon className="size-4" />
                </button>
              </div>
              <GameImage
                src={v.mark.image_url ?? v.weapon.image_url}
                alt={v.weapon.name_en}
                className="absolute top-2 right-10 size-16 sm:static sm:size-24 sm:self-center"
                fallback={<WeaponIcon category={v.weapon.category} className="hidden h-10 w-28 self-center sm:block" />}
              />
              <div className="flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/weapons/${v.weapon.slug}`}
                    className="block truncate font-heading text-xl tracking-wide uppercase hover:text-primary"
                  >
                    {v.weapon.name_en}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {v.weapon.category ? tw(`categories.${v.weapon.category}`) : ""}
                  </p>
                </div>
                {marks.length > 1 && (
                  <div role="group" aria-label={t("versionLabel")} className="flex shrink-0 rounded-lg bg-muted p-0.5">
                    {marks.map((m) => (
                      <button
                        key={m.mark}
                        type="button"
                        aria-pressed={m.mark === v.mark.mark}
                        onClick={() => setMark(i, m)}
                        className={cn(
                          "rounded-md px-2 py-1 text-xs font-semibold transition-colors",
                          m.mark === v.mark.mark ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        Mk{m.mark}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Ideas rápidas */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <SparklesIcon className="size-4 text-primary" aria-hidden />
          {t("ideas")}
        </span>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setKeys([...p.keys])}
            className="font-heading font-semibold tracking-wider uppercase border bg-card px-3 py-1 text-sm transition-colors hover:border-primary/60 hover:text-primary"
          >
            {t(`presets.${p.id}`)}
          </button>
        ))}
      </div>

      {chosen.length >= 2 && (
        <section aria-labelledby="compare-results" className="flex flex-col gap-4">
          <h2 id="compare-results" className="sr-only">
            {t("results")}
          </h2>
          {/* Resumen: quién gana más estadísticas */}
          <div className="flex flex-wrap gap-2">
            {chosen.map((v, i) => (
              <span
                key={v.key}
                className={cn(
                  "inline-flex items-center gap-2 font-heading font-semibold tracking-wider uppercase border px-3 py-1.5 text-sm",
                  wins[i] === topWins && topWins > 0 && "border-primary/60 bg-accent",
                )}
              >
                <span className="size-2.5 rounded-full" style={{ backgroundColor: SLOT_COLORS[i] }} aria-hidden />
                <span className="font-medium">
                  {v.weapon.name_en} Mk{v.mark.mark}
                </span>
                <span className="text-muted-foreground">{t("wins", { count: wins[i] })}</span>
                {wins[i] === topWins && topWins > 0 && <TrophyIcon className="size-3.5 text-primary" aria-hidden />}
              </span>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {MARK_STATS.map((s) => (
              <div key={s} className="hud-panel p-4">
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <h3 className="font-sans text-sm font-semibold tracking-normal normal-case">{tw(`statLabels.${s}`)}</h3>
                  {!HIGHER_IS_BETTER[s] && <span className="text-xs text-muted-foreground">{t("lowerBetter")}</span>}
                </div>
                <div className="flex flex-col gap-3">
                  {chosen.map((v, i) => {
                    const lootOnly = v.weapon.loot_only && s === "research_cost";
                    const raw = markStat(v.weapon, v.mark, s);
                    const win = isBest(v, s);
                    return (
                      <div key={v.key} className="flex items-center gap-3">
                        <span
                          className="flex size-5 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-bold text-white"
                          style={{ backgroundColor: SLOT_COLORS[i] }}
                          aria-label={v.weapon.name_en}
                        >
                          {i + 1}
                        </span>
                        <StatBar
                          className="flex-1"
                          value={lootOnly ? null : comparableStat(v.weapon, v.mark, s)}
                          max={maxima[s]}
                          color={SLOT_COLORS[i]}
                          title={`${v.weapon.name_en} Mk${v.mark.mark}`}
                        />
                        <span className="flex w-28 shrink-0 items-center justify-end gap-1 text-right text-sm">
                          {lootOnly ? (
                            <span className="text-xs text-muted-foreground">{tw("lootOnly")}</span>
                          ) : (
                            <span className={cn(win && "font-semibold")}>
                              <StatValue stat={s} value={raw} pellets={v.weapon.pellets} />
                            </span>
                          )}
                          {win && <TrophyIcon className="size-3.5 text-primary" aria-label={t("best")} />}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("scaleHint")}</p>
        </section>
      )}

      {/* Selector visual de armas */}
      <section id="weapon-picker" aria-labelledby="picker-title" className="scroll-mt-24 flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="picker-title" className="text-lg font-semibold uppercase">
            {chosen.length >= 2 ? t("pickerChange") : t("pickerTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">{isFull ? t("full") : t("pickerHint")}</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={tw("category")}>
          {(["all", ...categories] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
              className={cn(
                "font-heading font-semibold tracking-wider uppercase border px-3 py-1 text-sm transition-colors",
                filter === c
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {c === "all" ? tw("allCategories") : tw(`categories.${c}`)}
            </button>
          ))}
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {sorted
            .filter((w) => filter === "all" || w.category === filter)
            .map((w) => {
              const slot = chosen.findIndex((v) => v.weapon.id === w.id);
              const active = slot >= 0;
              const disabled = !active && isFull;
              return (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => toggle(w)}
                    disabled={disabled}
                    aria-pressed={active}
                    className={cn(
                      "relative flex w-full flex-col items-center gap-2 hud-panel px-2 pt-4 pb-3 transition-all",
                      active ? "border-transparent" : "hover:-translate-y-0.5 hover:border-primary/50",
                      disabled && "cursor-not-allowed opacity-40 hover:translate-y-0 hover:border-border",
                    )}
                    style={active ? { boxShadow: `0 0 0 2px ${SLOT_COLORS[slot]}` } : undefined}
                  >
                    {active && (
                      <span
                        className="absolute top-1.5 left-1.5 flex size-5 items-center justify-center rounded-full text-[0.65rem] font-bold text-white"
                        style={{ backgroundColor: SLOT_COLORS[slot] }}
                      >
                        {slot + 1}
                      </span>
                    )}
                    <GameImage
                      src={w.image_url}
                      alt=""
                      className={cn("size-16 transition-transform", active ? "scale-110" : "opacity-80")}
                      fallback={
                        <WeaponIcon
                          category={w.category}
                          className={cn("h-7 w-20", active ? "text-foreground" : "text-muted-foreground")}
                        />
                      }
                    />
                    <span className="font-heading text-sm tracking-wide uppercase">{w.name_en}</span>
                  </button>
                </li>
              );
            })}
        </ul>
      </section>
    </div>
  );
}

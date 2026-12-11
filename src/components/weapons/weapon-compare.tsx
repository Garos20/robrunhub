"use client";

import { useMemo, useState } from "react";
import { PlusIcon, TrophyIcon, XIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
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

  const format = useFormatter();
  const align = (i: number) =>
    chosen.length === 1 ? "items-start text-left" : i === 0 ? "items-start text-left" : i === chosen.length - 1 ? "items-end text-right" : "items-center text-center";

  return (
    <div className="flex flex-col gap-14">
      {/* Cartel de combate: las armas elegidas, separadas por «vs» */}
      {chosen.length === 0 ? (
        <a href="#weapon-picker" className="voice block border-y py-16 text-center text-4xl text-muted-foreground transition-colors hover:text-primary md:text-5xl">
          {t("pickerTitle")} →
        </a>
      ) : (
        <div className="relative grid items-start gap-y-10 border-b pb-12" style={{ gridTemplateColumns: `repeat(${chosen.length}, minmax(0, 1fr))` }}>
          {chosen.map((v, i) => {
            const color = SLOT_COLORS[i];
            const marks = sortedMarks(v.weapon);
            return (
              <div key={v.weapon.id} className={cn("relative flex min-w-0 flex-col gap-2", align(i), chosen.length > 1 && i > 0 && "md:pl-6", i < chosen.length - 1 && "md:pr-6")}>
                {i > 0 && (
                  <span aria-hidden className="voice absolute top-[3.2rem] -left-3 hidden -translate-x-1/2 text-5xl text-muted-foreground md:block lg:text-7xl">
                    {t("vs")}
                  </span>
                )}
                <span className="eyebrow flex items-center gap-2" style={{ color }}>
                  <span className="size-1.5 rounded-full" style={{ backgroundColor: color }} aria-hidden />
                  {t("corner", { n: i + 1 })}
                  <button
                    type="button"
                    onClick={() => toggle(v.weapon)}
                    className="ml-1 text-muted-foreground transition-colors hover:text-foreground"
                    aria-label={t("remove", { name: v.weapon.name_en })}
                  >
                    <XIcon className="size-3.5" />
                  </button>
                </span>
                <Link
                  href={`/weapons/${v.weapon.slug}`}
                  className={cn(
                    "block max-w-full truncate font-display leading-[0.85] font-extrabold uppercase transition-colors hover:text-primary",
                    chosen.length === 3 ? "text-4xl md:text-6xl lg:text-7xl" : "text-5xl md:text-7xl lg:text-8xl",
                  )}
                >
                  {v.weapon.name_en}
                </Link>
                <span className="eyebrow">
                  {v.weapon.category ? tw(`categories.${v.weapon.category}`) : ""}
                  {v.weapon.buy_price !== null && !v.weapon.loot_only && <> · {format.number(v.weapon.buy_price)} $</>}
                </span>
                <GameImage
                  src={v.mark.image_url ?? v.weapon.image_url}
                  alt=""
                  className={cn("-my-8 size-56 drop-shadow-[0_30px_40px_rgba(0,0,0,0.9)] md:-my-14 md:size-80", i === chosen.length - 1 && chosen.length > 1 && "-scale-x-100")}
                  fallback={<WeaponIcon category={v.weapon.category} className="my-6 h-10 w-40 text-muted-foreground" />}
                />
                {marks.length > 1 && (
                  <div role="group" aria-label={t("versionLabel")} className="flex gap-4">
                    {marks.map((m) => (
                      <button
                        key={m.mark}
                        type="button"
                        aria-pressed={m.mark === v.mark.mark}
                        onClick={() => setMark(i, m)}
                        className={cn(
                          "border-b pb-1 font-mono text-xs transition-colors",
                          m.mark === v.mark.mark ? "border-current text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                        )}
                      >
                        Mk{m.mark}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Ideas rápidas */}
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <span className="eyebrow">{t("ideas")}</span>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setKeys([...p.keys])}
            className="voice text-xl text-foreground/80 transition-colors hover:text-primary md:text-2xl"
          >
            {t(`presets.${p.id}`)}
          </button>
        ))}
        {chosen.length > 0 && !isFull && (
          <a href="#weapon-picker" className="eyebrow ml-auto inline-flex items-center gap-1.5 text-foreground hover:text-primary">
            <PlusIcon className="size-3.5" aria-hidden />
            {t("addWeapon")}
          </a>
        )}
      </div>

      {chosen.length >= 2 && (
        <section aria-labelledby="compare-results" className="flex flex-col">
          <h2 id="compare-results" className="sr-only">
            {t("results")}
          </h2>
          {/* Quién gana más estadísticas */}
          <p className="mb-8 flex flex-wrap gap-x-8 gap-y-2">
            {chosen.map((v, i) => (
              <span key={v.key} className="voice inline-flex items-center gap-2 text-2xl">
                <span className="size-2 rounded-full" style={{ backgroundColor: SLOT_COLORS[i] }} aria-hidden />
                <span className={cn(wins[i] === topWins && topWins > 0 ? "text-foreground" : "text-muted-foreground")}>
                  {v.weapon.name_en} {t("wins", { count: wins[i] })}
                </span>
                {wins[i] === topWins && topWins > 0 && <TrophyIcon className="size-4 text-primary" aria-hidden />}
              </span>
            ))}
          </p>

          <div className="border-t">
            {MARK_STATS.map((s) => {
              const cells = chosen.map((v, i) => {
                const lootOnly = v.weapon.loot_only && s === "research_cost";
                const value = lootOnly ? null : comparableStat(v.weapon, v.mark, s);
                const pct = value === null || maxima[s] <= 0 ? 0 : Math.max(2, Math.min(100, (value / maxima[s]) * 100));
                const content = lootOnly ? (
                  <span className="text-base text-muted-foreground">{tw("lootOnly")}</span>
                ) : (
                  <StatValue stat={s} value={markStat(v.weapon, v.mark, s)} pellets={v.weapon.pellets} />
                );
                return { v, i, pct, content, win: isBest(v, s) };
              });
              const label = (
                <span className="flex flex-col items-center text-center">
                  <span className="eyebrow text-foreground">{tw(`statLabels.${s}`)}</span>
                  {!HIGHER_IS_BETTER[s] && <span className="mt-1 font-mono text-[10px] text-muted-foreground">{t("lowerBetter")}</span>}
                </span>
              );
              const valueClass = (win: boolean) =>
                cn("font-display text-3xl leading-none font-bold tabular-nums md:text-4xl", !win && "text-foreground/55");

              // Dos armas: tira y afloja desde el centro
              if (chosen.length === 2) {
                const [a, b] = cells;
                return (
                  <div key={s} className="grid grid-cols-[1fr_6.5rem_1fr] items-center gap-3 border-b py-5 md:grid-cols-[1fr_10rem_1fr] md:gap-6">
                    <div className="flex items-center justify-end gap-4">
                      <span className={valueClass(a.win)} style={a.win ? { color: SLOT_COLORS[0] } : undefined}>
                        {a.content}
                      </span>
                      <span className="hidden h-[3px] w-full max-w-72 justify-end sm:flex">
                        <span className="h-full transition-[width] duration-500" style={{ width: `${a.pct.toFixed(2)}%`, backgroundColor: a.win ? SLOT_COLORS[0] : "oklch(1 0 0 / 0.25)" }} />
                      </span>
                    </div>
                    {label}
                    <div className="flex items-center gap-4">
                      <span className="hidden h-[3px] w-full max-w-72 sm:flex">
                        <span className="h-full transition-[width] duration-500" style={{ width: `${b.pct.toFixed(2)}%`, backgroundColor: b.win ? SLOT_COLORS[1] : "oklch(1 0 0 / 0.25)" }} />
                      </span>
                      <span className={valueClass(b.win)} style={b.win ? { color: SLOT_COLORS[1] } : undefined}>
                        {b.content}
                      </span>
                    </div>
                  </div>
                );
              }
              // Tres armas: una columna por arma
              return (
                <div key={s} className="grid grid-cols-[6rem_repeat(3,minmax(0,1fr))] items-center gap-4 border-b py-5 md:grid-cols-[10rem_repeat(3,minmax(0,1fr))] md:gap-8">
                  {label}
                  {cells.map((c) => (
                    <div key={c.v.key} className="min-w-0">
                      <span className={valueClass(c.win)} style={c.win ? { color: SLOT_COLORS[c.i] } : undefined}>
                        {c.content}
                      </span>
                      <span className="mt-3 block h-[3px] bg-white/10">
                        <span className="block h-full transition-[width] duration-500" style={{ width: `${c.pct.toFixed(2)}%`, backgroundColor: c.win ? SLOT_COLORS[c.i] : "oklch(1 0 0 / 0.25)" }} />
                      </span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <p className="mt-4 font-mono text-xs text-muted-foreground">{t("scaleHint")}</p>
        </section>
      )}

      {/* Selector de armas: rejilla de líneas finas */}
      <section id="weapon-picker" aria-labelledby="picker-title" className="flex scroll-mt-24 flex-col gap-6">
        <div className="flex flex-col gap-2 border-b pb-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="picker-title" className="font-display text-4xl leading-none font-extrabold uppercase md:text-5xl">
              {chosen.length >= 2 ? t("pickerChange") : t("pickerTitle")}
            </h2>
            <p className="voice mt-2 text-xl text-muted-foreground">{isFull ? t("full") : t("pickerHint")}</p>
          </div>
          <div className="flex gap-6 overflow-x-auto [scrollbar-width:none]" role="group" aria-label={tw("category")}>
            {(["all", ...categories] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={filter === c}
                onClick={() => setFilter(c)}
                className={cn(
                  "eyebrow shrink-0 border-b-2 pb-1 transition-colors",
                  filter === c ? "border-primary text-foreground" : "border-transparent hover:text-foreground",
                )}
              >
                {c === "all" ? tw("allCategories") : tw(`categories.${c}`)}
              </button>
            ))}
          </div>
        </div>
        <ul className="grid grid-cols-2 border-t border-l sm:grid-cols-3 lg:grid-cols-6">
          {sorted
            .filter((w) => filter === "all" || w.category === filter)
            .map((w) => {
              const slot = chosen.findIndex((v) => v.weapon.id === w.id);
              const active = slot >= 0;
              const disabled = !active && isFull;
              return (
                <li key={w.id} className="border-r border-b">
                  <button
                    type="button"
                    onClick={() => toggle(w)}
                    disabled={disabled}
                    aria-pressed={active}
                    className={cn(
                      "relative flex w-full flex-col items-center gap-2 px-3 pt-5 pb-4 transition-colors",
                      active ? "bg-white/[0.04]" : "hover:bg-white/[0.025]",
                      disabled && "cursor-not-allowed opacity-35 hover:bg-transparent",
                    )}
                    style={active ? { boxShadow: `inset 0 2px 0 ${SLOT_COLORS[slot]}` } : undefined}
                  >
                    {active && (
                      <span className="eyebrow absolute top-2 left-3 text-[0.6rem]" style={{ color: SLOT_COLORS[slot] }}>
                        {slot + 1}
                      </span>
                    )}
                    <GameImage
                      src={w.image_url}
                      alt=""
                      className={cn("h-14 w-28 transition-transform", active ? "scale-110" : "opacity-75")}
                      fallback={<WeaponIcon category={w.category} className={cn("h-7 w-20", active ? "text-foreground" : "text-muted-foreground")} />}
                    />
                    <span className={cn("font-display text-lg font-bold tracking-wide uppercase", active ? "text-foreground" : "text-foreground/80")}>
                      {w.name_en}
                    </span>
                  </button>
                </li>
              );
            })}
        </ul>
      </section>
    </div>
  );
}

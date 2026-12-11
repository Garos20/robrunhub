"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { heistTier, HEIST_TIERS, localized, type Heist, type HeistTier } from "@/lib/types/game";
import { cn } from "@/lib/utils";

const TIER_COLOR: Record<HeistTier, string> = {
  none: "var(--color-ok)",
  mini_drill: "var(--color-primary)",
  drill: "var(--color-danger)",
};
const TIER_DOT: Record<HeistTier, string> = { none: "bg-ok", mini_drill: "bg-primary", drill: "bg-danger" };

type Point = { slug: string; name: string; time: number; loot: number; tier: HeistTier; label: string };

/** Botín frente a tiempo, ambos en escala logarítmica: arriba a la izquierda, lo que más rinde. */
export function LootTimeChart({ heists }: { heists: Heist[] }) {
  const t = useTranslations("Heists");
  const locale = useLocale();
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const compact = useMemo(() => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }), [locale]);

  const byTier = useMemo(() => {
    const points: Point[] = heists
      .filter((h) => h.loot_max !== null && h.time_seconds !== null && h.time_seconds > 0)
      .map((h) => ({
        slug: h.slug,
        name: localized(h, locale).name,
        time: h.time_seconds!,
        loot: h.loot_max!,
        tier: heistTier(h),
        label: "",
      }));
    // Etiqueta directa solo para los dos que más pagan (el resto, al pasar el ratón).
    const top = new Set([...points].sort((a, b) => b.loot - a.loot).slice(0, 2).map((p) => p.slug));
    for (const p of points) if (top.has(p.slug)) p.label = p.name;
    return HEIST_TIERS.map((tier) => ({ tier, points: points.filter((p) => p.tier === tier) }));
  }, [heists, locale]);

  return (
    <figure className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-x-6 gap-y-2" aria-hidden>
        {HEIST_TIERS.map((tier) => (
          <span key={tier} className="eyebrow inline-flex items-center gap-2 text-foreground/80">
            <span className={cn("size-2 rounded-full", TIER_DOT[tier])} />
            {t(`tiers.${tier}`)}
          </span>
        ))}
      </div>
      <div className="h-[420px] w-full md:h-[480px]">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 16, right: 24, bottom: 28, left: 8 }}>
            <CartesianGrid stroke="oklch(1 0 0 / 0.06)" />
            <XAxis
              type="number"
              dataKey="time"
              scale="log"
              domain={[3, 500]}
              ticks={[5, 10, 30, 60, 120, 300]}
              tickFormatter={(v: number) => (v >= 60 ? `${v / 60} min` : `${v} s`)}
              tick={{ fill: "var(--color-muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
              stroke="oklch(1 0 0 / 0.15)"
              label={{ value: t("chart.x"), position: "insideBottom", offset: -18, fill: "var(--color-muted-foreground)", fontSize: 11 }}
            />
            <YAxis
              type="number"
              dataKey="loot"
              scale="log"
              domain={[200, 6_000_000]}
              ticks={[1_000, 10_000, 100_000, 1_000_000]}
              tickFormatter={(v: number) => `${compact.format(v)} $`}
              tick={{ fill: "var(--color-muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
              stroke="oklch(1 0 0 / 0.15)"
              width={64}
            />
            <ZAxis range={[90, 90]} />
            <Tooltip
              cursor={{ stroke: "oklch(1 0 0 / 0.2)", strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                const p = active ? (payload?.[0]?.payload as Point | undefined) : undefined;
                if (!p) return null;
                return (
                  <div className="border bg-background/95 px-3 py-2 text-xs backdrop-blur">
                    <p className="font-heading text-sm font-semibold tracking-wide uppercase">{p.name}</p>
                    <p className="mt-1 font-mono text-muted-foreground">
                      {number.format(p.loot)} $ · {p.time >= 60 ? `${Math.floor(p.time / 60)} min ${p.time % 60} s` : `${p.time} s`}
                    </p>
                  </div>
                );
              }}
            />
            {byTier.map(({ tier, points }) => (
              <Scatter
                key={tier}
                name={t(`tiers.${tier}`)}
                data={points}
                fill={TIER_COLOR[tier]}
                stroke="oklch(0.145 0 0)"
                strokeWidth={2}
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="label"
                  content={({ x, y, value }) =>
                    value ? (
                      <text
                        x={Number(x) - 4}
                        y={Number(y) + 4}
                        textAnchor="end"
                        fill="var(--color-foreground)"
                        fontSize={11}
                        letterSpacing="0.08em"
                        className="font-heading uppercase"
                      >
                        {String(value)}
                      </text>
                    ) : null
                  }
                />
              </Scatter>
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="font-mono text-[11px] text-muted-foreground">{t("chart.caption")}</figcaption>
    </figure>
  );
}

"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PLAYER_RANGES, type PlayerRange, type PlayerSeries } from "@/lib/types/players";
import { cn } from "@/lib/utils";

const AXIS_FORMAT: Record<PlayerRange, Intl.DateTimeFormatOptions> = {
  "24h": { hour: "2-digit", minute: "2-digit" },
  "7d": { weekday: "short", day: "numeric" },
  "30d": { day: "numeric", month: "short" },
};
const FULL_FORMAT: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };
const RANGE_LABEL = { "24h": "range24h", "7d": "range7d", "30d": "range30d" } as const;

// Las horas se muestran en la zona horaria del navegador: solo se formatean tras montar.
const subscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export function PlayerChart({ series }: { series: PlayerSeries }) {
  const t = useTranslations("PlayerChart");
  const locale = useLocale();
  const mounted = useMounted();
  const [range, setRange] = useState<PlayerRange>("24h");

  const points = series[range];
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const compact = useMemo(
    () => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }),
    [locale],
  );
  const axisDate = useMemo(() => new Intl.DateTimeFormat(locale, AXIS_FORMAT[range]), [locale, range]);
  const fullDate = useMemo(() => new Intl.DateTimeFormat(locale, FULL_FORMAT), [locale]);
  const peak = points.reduce((m, p) => Math.max(m, p.max), 0);
  const hasData = points.length >= 2;

  return (
    <section className="hud-panel flex min-w-0 flex-col gap-5 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="hud-label">{t("title")}</h2>
          {hasData && (
            <p className="mt-2 flex items-baseline gap-3">
              <span className="font-display text-5xl leading-none font-black text-primary tabular-nums glow">
                {number.format(peak)}
              </span>
              <span className="hud-label">{t("peakInRange")}</span>
            </p>
          )}
        </div>
        <div role="group" aria-label={t("rangeLabel")} className="flex border bg-black/40 p-0.5">
          {PLAYER_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => setRange(r)}
              className={cn(
                "px-3.5 py-1.5 font-heading text-xs font-bold tracking-[0.15em] uppercase transition-colors",
                range === r
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(RANGE_LABEL[r])}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full">
        {!hasData ? (
          <p className="flex h-full items-center justify-center rounded-lg border border-dashed px-6 text-center text-sm text-muted-foreground">
            {t("empty")}
          </p>
        ) : mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="players-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 6" />
              <XAxis
                dataKey="t"
                tickFormatter={(v: string) => axisDate.format(new Date(v))}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
                tickLine={false}
                axisLine={false}
                minTickGap={32}
              />
              <YAxis
                width={44}
                tickFormatter={(v: number) => compact.format(v)}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ stroke: "var(--primary)", strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as (typeof points)[number] | undefined;
                  if (!active || !p) return null;
                  return (
                    <div className="border border-primary/40 bg-popover/95 px-3 py-2 font-mono text-xs shadow-lg backdrop-blur">
                      <p className="mb-1 text-muted-foreground">{fullDate.format(new Date(p.t))}</p>
                      <p>
                        {t("average")}:{" "}
                        <span className="font-semibold tabular-nums">{number.format(p.avg)}</span>
                      </p>
                      <p>
                        {t("peak")}:{" "}
                        <span className="font-semibold tabular-nums">{number.format(p.max)}</span>
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="avg"
                name={t("average")}
                stroke="var(--chart-1)"
                strokeWidth={2}
                fill="url(#players-fill)"
                activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full animate-pulse rounded-lg bg-muted/40" />
        )}
      </div>

      {hasData && mounted && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
            {t("showTable")}
          </summary>
          <div className="mt-2 max-h-56 overflow-auto rounded border">
            <table className="w-full">
              <thead className="sticky top-0 bg-card text-left text-muted-foreground">
                <tr>
                  <th className="px-2 py-1 font-medium">{t("time")}</th>
                  <th className="px-2 py-1 text-right font-medium">{t("average")}</th>
                  <th className="px-2 py-1 text-right font-medium">{t("peak")}</th>
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.t} className="border-t">
                    <td className="px-2 py-1">{fullDate.format(new Date(p.t))}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{number.format(p.avg)}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{number.format(p.max)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}

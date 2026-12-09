"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PlaytimeSnapshot } from "@/lib/types/steam-players";

const subscribe = () => () => {};
const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false);

export function PlaytimeChart({ snapshots }: { snapshots: PlaytimeSnapshot[] }) {
  const t = useTranslations("Players");
  const locale = useLocale();
  const mounted = useMounted();
  const points = useMemo(
    () => snapshots.map((s) => ({ d: s.recorded_on, h: s.playtime_minutes / 60 })),
    [snapshots],
  );
  // Las fechas son días (UTC): se formatean en UTC para no desplazarlas un día.
  const short = useMemo(() => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }), [locale]);
  const long = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }), [locale]);
  const hours = (h: number) => t("hoursValue", { hours: h });
  const hasData = points.length >= 2;

  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-5">
      <h2 className="font-sans text-sm font-medium tracking-normal text-muted-foreground normal-case">
        {t("chartTitle")}
      </h2>
      <div className="h-56 w-full">
        {!hasData ? (
          <p className="flex h-full items-center justify-center rounded-lg border border-dashed px-6 text-center text-sm text-muted-foreground">
            {t("chartEmpty")}
          </p>
        ) : mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="playtime-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="d"
                tickFormatter={(v: string) => short.format(new Date(v))}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={28}
              />
              <YAxis
                width={52}
                tickFormatter={(v: number) => hours(Math.round(v))}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as (typeof points)[number] | undefined;
                  if (!active || !p) return null;
                  return (
                    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
                      <p className="text-muted-foreground">{long.format(new Date(p.d))}</p>
                      <p className="font-semibold tabular-nums">{hours(p.h)}</p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="h"
                stroke="var(--chart-1)"
                strokeWidth={2}
                fill="url(#playtime-fill)"
                activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full animate-pulse rounded-lg bg-muted/40" />
        )}
      </div>
      {hasData && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{t("chartTable")}</summary>
          <div className="mt-2 max-h-56 overflow-auto rounded border">
            <table className="w-full">
              <thead className="sticky top-0 bg-card text-left text-muted-foreground">
                <tr>
                  <th className="px-2 py-1 font-medium">{t("date")}</th>
                  <th className="px-2 py-1 text-right font-medium">{t("hours")}</th>
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.d} className="border-t">
                    <td className="px-2 py-1">{long.format(new Date(p.d))}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{hours(p.h)}</td>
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

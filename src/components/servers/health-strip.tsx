import { getFormatter, getTranslations } from "next-intl/server";
import type { Incident } from "@/lib/robrunstatus";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;

/** Últimos 30 días: una barra por día, su altura son los minutos con incidencias. */
export async function HealthStrip({ incidents, until }: { incidents: Incident[]; until: string }) {
  const [t, format] = await Promise.all([getTranslations("Servers"), getFormatter()]);
  const end = new Date(until);
  end.setUTCHours(0, 0, 0, 0);
  const days = Array.from({ length: 30 }, (_, i) => {
    const start = end.getTime() - (29 - i) * DAY;
    const list = incidents.filter((inc) => {
      const at = new Date(inc.startedAt).getTime();
      return at >= start && at < start + DAY;
    });
    const minutes = list.reduce((sum, inc) => sum + (inc.minutes ?? 0), 0);
    return { start, minutes, count: list.length };
  });
  const worst = Math.max(60, ...days.map((d) => d.minutes));
  const clean = days.filter((d) => d.count === 0).length;
  const day = (ms: number) => format.dateTime(new Date(ms), { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <figure className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="voice text-3xl md:text-4xl">{t("control.clean", { count: clean, total: days.length })}</p>
        <p className="flex items-center gap-5 font-mono text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-2"><span className="h-3 w-1.5 bg-ok/60" aria-hidden />{t("control.noIncidents")}</span>
          <span className="inline-flex items-center gap-2"><span className="h-3 w-1.5 bg-hazard" aria-hidden />{t("control.someIncidents")}</span>
          <span className="inline-flex items-center gap-2"><span className="h-3 w-1.5 bg-danger" aria-hidden />{t("control.longIncidents")}</span>
        </p>
      </div>
      <ol className="flex h-28 items-end gap-1 border-b md:gap-1.5">
        {days.map((d) => {
          const label = d.count === 0 ? t("control.dayClean", { date: day(d.start) }) : t("control.dayIncidents", { date: day(d.start), minutes: d.minutes, count: d.count });
          return (
            <li key={d.start} className="group relative flex h-full flex-1 items-end" title={label}>
              <span className="sr-only">{label}</span>
              <span
                aria-hidden
                className={cn(
                  "w-full transition-opacity group-hover:opacity-100",
                  d.count === 0 ? "h-2 bg-ok/50" : d.minutes >= 60 ? "bg-danger opacity-90" : "bg-hazard opacity-90",
                )}
                style={d.count === 0 ? undefined : { height: `${Math.max(12, (d.minutes / worst) * 100).toFixed(1)}%` }}
              />
            </li>
          );
        })}
      </ol>
      <figcaption className="flex justify-between font-mono text-[11px] text-muted-foreground">
        <span>{day(days[0].start)}</span>
        <span className="hidden sm:inline">{t("control.healthNote")}</span>
        <span>{day(days[days.length - 1].start)}</span>
      </figcaption>
    </figure>
  );
}

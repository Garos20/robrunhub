import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { CircleAlertIcon, CircleCheckIcon, CircleHelpIcon, CircleXIcon, ExternalLinkIcon, RefreshCwIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { Countdown } from "@/components/servers/countdown";
import { getRecentWipes, getServerStatus, ROBRUNSTATUS_URL, type ServerStatus } from "@/lib/robrunstatus";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Servers");
  return { title: t("title"), description: t("subtitle") };
}

const STATE_STYLE: Record<ServerStatus["state"], { icon: typeof CircleCheckIcon; className: string }> = {
  ok: { icon: CircleCheckIcon, className: "border-emerald-500/40 text-emerald-400" },
  warn: { icon: CircleAlertIcon, className: "border-primary/50 text-primary" },
  down: { icon: CircleXIcon, className: "border-destructive/60 text-destructive" },
  unknown: { icon: CircleHelpIcon, className: "border-border text-muted-foreground" },
};

function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-2 rounded-xl border bg-card p-5", className)}>
      <h2 className="font-sans text-sm font-medium tracking-normal text-muted-foreground normal-case">{title}</h2>
      {children}
    </section>
  );
}

async function StatusPanel() {
  const [t, format, result, wipes] = await Promise.all([
    getTranslations("Servers"),
    getFormatter(),
    getServerStatus(),
    getRecentWipes(),
  ]);
  if (!result.ok) return <LoadError />;
  const s = result.data;
  const { icon: StateIcon, className: stateClass } = STATE_STYLE[s.state];
  const n = (v: number | null) => (v === null ? "—" : format.number(v));
  // Horas del servidor en UTC: se indica la zona para no confundir.
  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });

  return (
    <div className="flex flex-col gap-4">
      {s.stale && <p className="text-sm text-primary">{t("stale")}</p>}

      <div className="grid gap-4 md:grid-cols-3">
        <Card title={t("status")}>
          <p className={cn("inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-lg font-semibold", stateClass)}>
            <StateIcon className="size-5" aria-hidden />
            {s.state === "unknown" && s.label ? s.label : t(`states.${s.state}`)}
          </p>
          {s.since && <p className="text-xs text-muted-foreground">{t("since", { date: dateTime(s.since) })}</p>}
        </Card>
        <Card title={t("playersNow")}>
          <p className="font-heading text-4xl font-bold tabular-nums">{n(s.players)}</p>
          <p className="text-xs text-muted-foreground">
            {t("peak24h")}: <span className="tabular-nums">{n(s.peak24h)}</span>
          </p>
        </Card>
        <Card title={t("peakAll")}>
          <p className="font-heading text-4xl font-bold tabular-nums">{n(s.peakAll)}</p>
          {s.peakAllAt && (
            <p className="text-xs text-muted-foreground">
              {t("peakAllDate", { date: format.dateTime(new Date(s.peakAllAt), { dateStyle: "medium" }) })}
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t("nextWipe")}>
          <ul className="flex flex-col gap-3">
            {(["eu", "us"] as const).map((region) => {
              const at = s.nextWipe[region];
              return (
                <li key={region} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <span className="flex items-center gap-2 font-medium">
                    <RefreshCwIcon className="size-4 text-primary" aria-hidden />
                    {t(`regions.${region}`)}
                  </span>
                  {at ? (
                    <span className="text-right">
                      <span className="block font-semibold">
                        <Countdown target={at} />
                      </span>
                      <span className="block text-xs text-muted-foreground">{dateTime(at)}</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </li>
              );
            })}
          </ul>
          {s.nextWipe.estimate && (
            <p className="mt-1 w-fit rounded border border-dashed px-1.5 py-px text-xs text-muted-foreground italic">
              {t("estimated")}
            </p>
          )}
        </Card>

        <Card title={t("reports")}>
          <p className="text-2xl font-semibold">{t("reportsLast15", { count: s.reportsLast15 ?? 0 })}</p>
          {s.topReport && <p className="text-sm text-muted-foreground">{t("topReport", { reason: s.topReport })}</p>}
        </Card>
      </div>

      {wipes.ok && wipes.data.length > 0 && (
        <Card title={t("recentWipes")}>
          <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {wipes.data.map((w) => (
              <li key={w} className="tabular-nums">
                {dateTime(w)}
              </li>
            ))}
          </ul>
          {s.launch && (
            <p className="text-xs text-muted-foreground">
              {t("launch")}: {dateTime(s.launch)}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}

export default async function ServersPage() {
  const t = await getTranslations("Servers");
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:py-14">
      <PageHeader title={t("title")} subtitle={t("subtitle")} image="/backgrounds/servers.webp" />
      <Suspense fallback={<SkeletonBlock className="h-80" />}>
        <StatusPanel />
      </Suspense>
      <footer className="flex flex-col gap-1 text-xs text-muted-foreground">
        <p>
          {t.rich("credit", {
            source: (chunks) => (
              <a
                href={ROBRUNSTATUS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-primary hover:underline"
              >
                {chunks}
                <ExternalLinkIcon className="size-3" aria-hidden />
              </a>
            ),
          })}
        </p>
        <p>{t("noServerPopulation")}</p>
      </footer>
    </div>
  );
}

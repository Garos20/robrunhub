import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { ExternalLinkIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { PageHeader } from "@/components/common/page-header";
import { SectionTitle } from "@/components/common/section-title";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { Countdown } from "@/components/servers/countdown";
import { ServerList } from "@/components/servers/server-list";
import { ServerLookup } from "@/components/servers/server-lookup";
import { getActiveServers } from "@/lib/data/game-servers";
import { getIncidents, getRecentWipes, getServerStatus, ROBRUNSTATUS_URL, type ServerStatus } from "@/lib/robrunstatus";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Servers");
  return { title: t("title"), description: t("subtitle") };
}

const STATE_TONE: Record<ServerStatus["state"], { text: string; dot: string }> = {
  ok: { text: "text-ok", dot: "bg-ok" },
  warn: { text: "text-hazard", dot: "bg-hazard" },
  down: { text: "text-danger", dot: "bg-danger" },
  unknown: { text: "text-muted-foreground", dot: "bg-muted-foreground" },
};

function Stat({ label, value, note }: { label: string; value: string; note?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-l border-border pl-4">
      <span className="hud-label">{label}</span>
      <span className="font-display text-4xl leading-none font-black tabular-nums md:text-5xl">{value}</span>
      {note && <span className="text-xs text-muted-foreground">{note}</span>}
    </div>
  );
}

async function StatusBoard() {
  const [t, format, result] = await Promise.all([getTranslations("Servers"), getFormatter(), getServerStatus()]);
  if (!result.ok) return <LoadError />;
  const s = result.data;
  const tone = STATE_TONE[s.state];
  const n = (v: number | null) => (v === null ? "—" : format.number(v));
  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });

  return (
    <div className="flex flex-col gap-3">
      {s.stale && <p className="text-sm text-hazard">{t("stale")}</p>}
      <div className="grid gap-3 lg:grid-cols-3">
        {/* Estado general */}
        <section className="hud-panel relative overflow-hidden p-6 md:p-8 lg:col-span-2">
          <h2 className="hud-label">{t("status")}</h2>
          <p className={cn("mt-3 flex items-center gap-4 font-display text-6xl leading-none font-black uppercase md:text-8xl", tone.text)}>
            <span className="relative flex size-5 shrink-0" aria-hidden>
              <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60", tone.dot)} />
              <span className={cn("relative inline-flex size-5 rounded-full", tone.dot)} />
            </span>
            {t(`states.${s.state}`)}
          </p>
          {s.since && <p className="mt-3 font-mono text-xs text-muted-foreground uppercase">{t("since", { date: dateTime(s.since) })}</p>}
          <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-3">
            <Stat label={t("playersNow")} value={n(s.players)} />
            <Stat label={t("peak24h")} value={n(s.peak24h)} />
            <Stat
              label={t("peakAll")}
              value={n(s.peakAll)}
              note={s.peakAllAt ? t("peakAllDate", { date: format.dateTime(new Date(s.peakAllAt), { dateStyle: "medium" }) }) : undefined}
            />
          </div>
        </section>

        {/* Problemas reportados */}
        <section className="hud-panel flex flex-col gap-3 p-6">
          <h2 className="hud-label">{t("reports")}</h2>
          <p className="font-display text-7xl leading-none font-black text-primary tabular-nums glow">{n(s.reportsLast15)}</p>
          <p className="text-sm text-muted-foreground">{t("reportsWindow")}</p>
          {s.topReport && (
            <p className="mt-auto border-t pt-3 text-sm">
              <span className="hud-label block">{t("topReportLabel")}</span>
              <span className="mt-1 block font-medium">{s.topReport}</span>
            </p>
          )}
          {s.incident && (
            <p className="border-t pt-3 text-sm">
              <span className="hud-label block">{t("lastIncident")}</span>
              <span className="mt-1 block">{s.incident.title}</span>
              {s.incident.startedAt && (
                <span className="mt-0.5 block font-mono text-xs text-muted-foreground">{dateTime(s.incident.startedAt)}</span>
              )}
            </p>
          )}
        </section>
      </div>

      {/* Regiones: próxima tanda de servidores nuevos */}
      <div className="grid gap-3 md:grid-cols-2">
        {(["eu", "us"] as const).map((region) => {
          const at = s.nextFresh[region];
          return (
            <section key={region} className="hud-panel relative overflow-hidden p-6">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-2 -bottom-6 font-display text-[9rem] leading-none font-black text-transparent [-webkit-text-stroke:1px_oklch(1_0_0/0.12)]"
              >
                {region.toUpperCase()}
              </span>
              <h2 className="hud-label text-foreground">{t(`regions.${region}`)}</h2>
              <p className="mt-4 hud-label">{t("freshServers")}</p>
              {at ? (
                <>
                  <p className="mt-1 font-display text-5xl leading-none font-black text-primary glow md:text-6xl">
                    <Countdown target={at} bare />
                  </p>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">{dateTime(at)}</p>
                </>
              ) : (
                <p className="mt-1 text-muted-foreground">—</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

async function History() {
  const [t, format, incidents, wipes] = await Promise.all([
    getTranslations("Servers"),
    getFormatter(),
    getIncidents(8),
    getRecentWipes(),
  ]);
  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });

  return (
    <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
      <section className="hud-panel p-6">
        <h3 className="hud-label">{t("incidents")}</h3>
        {!incidents.ok ? (
          <div className="mt-4">
            <LoadError />
          </div>
        ) : (
          <ol className="relative mt-5 flex flex-col gap-5 border-l border-border pl-6">
            {incidents.data.map((inc) => (
              <li key={inc.id} className="relative">
                <span
                  aria-hidden
                  className={cn("absolute top-1.5 -left-[29px] size-2.5 rotate-45", inc.resolvedAt ? "bg-muted-foreground" : "bg-danger")}
                />
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground uppercase">
                  <time dateTime={inc.startedAt}>{dateTime(inc.startedAt)}</time>
                  <span className="border px-1.5 text-[10px] text-foreground/80">{inc.region}</span>
                  {inc.minutes !== null && <span>{t("minutes", { count: inc.minutes })}</span>}
                </p>
                <p className="mt-1 text-sm">{inc.title}</p>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-5 text-xs text-muted-foreground">{t("incidentsNote")}</p>
      </section>
      <section className="hud-panel p-6">
        <h3 className="hud-label">{t("recentWipes")}</h3>
        {wipes.ok && wipes.data.length > 0 ? (
          <ul className="mt-5 flex flex-col divide-y divide-border">
            {wipes.data.map((w) => (
              <li key={w} className="flex items-center justify-between py-2 font-mono text-sm">
                <span>{dateTime(w)}</span>
                <span aria-hidden className="hazard h-1.5 w-8 opacity-60" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">—</p>
        )}
      </section>
    </div>
  );
}

async function CommunityList() {
  const result = await getActiveServers();
  if (!result.ok) return <LoadError />;
  return <ServerList servers={result.data} />;
}

export default async function ServersPage() {
  const t = await getTranslations("Servers");
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-16 px-4 py-10 md:py-14">
      <PageHeader title={t("title")} subtitle={t("subtitle")} image="/backgrounds/servers.webp" navKey="servers" />

      <Suspense fallback={<SkeletonBlock className="h-96" />}>
        <StatusBoard />
      </Suspense>

      <section aria-labelledby="servers-lookup">
        <SectionTitle index="01" id="servers-lookup" title={t("lookup.title")} />
        <div className="hud-panel grid gap-8 p-6 md:p-8 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col gap-3 text-sm text-muted-foreground">
            <p className="text-base text-foreground">{t("lookup.intro")}</p>
            <p>{t("lookup.howTo")}</p>
            <p>{t("lookup.wipeRule")}</p>
          </div>
          <ServerLookup />
        </div>
      </section>

      <section aria-labelledby="servers-list">
        <SectionTitle index="02" id="servers-list" title={t("list.title")} />
        <p className="-mt-3 mb-5 max-w-3xl text-sm text-muted-foreground">{t("list.intro")}</p>
        <Suspense fallback={<SkeletonBlock className="h-96" />}>
          <CommunityList />
        </Suspense>
      </section>

      <section aria-labelledby="servers-history">
        <SectionTitle index="03" id="servers-history" title={t("historyTitle")} />
        <Suspense fallback={<SkeletonBlock className="h-80" />}>
          <History />
        </Suspense>
      </section>

      <footer className="flex flex-col gap-1 border-t pt-4 text-xs text-muted-foreground">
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

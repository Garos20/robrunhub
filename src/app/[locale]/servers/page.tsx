import { Suspense } from "react";
import type { Metadata } from "next";
import { ExternalLinkIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { PageHeader, Voice } from "@/components/common/page-header";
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

/** Pulso del momento: reportes de problemas y la última incidencia, en una línea. */
async function Pulse() {
  const [t, format, result] = await Promise.all([getTranslations("Servers"), getFormatter(), getServerStatus()]);
  if (!result.ok) return <LoadError />;
  const s = result.data;
  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });
  return (
    <div className="grid border-y md:grid-cols-[1fr_1.4fr_1.4fr]">
      <div className="border-b py-6 md:border-b-0 md:pr-8">
        <p className="eyebrow">{t("reports")}</p>
        <p className="mt-3 font-mono text-5xl tabular-nums">{s.reportsLast15 === null ? "—" : format.number(s.reportsLast15)}</p>
        <p className="mt-2 text-sm text-muted-foreground">{t("reportsWindow")}</p>
      </div>
      <div className="border-b py-6 md:border-b-0 md:border-l md:px-8">
        <p className="eyebrow">{t("topReportLabel")}</p>
        <p className="voice mt-3 text-3xl">{s.topReport ?? "—"}</p>
      </div>
      <div className="py-6 md:border-l md:pl-8">
        <p className="eyebrow">{t("lastIncident")}</p>
        {s.incident ? (
          <>
            <p className="voice mt-3 text-3xl">{s.incident.title}</p>
            {s.incident.startedAt && <p className="mt-2 font-mono text-xs text-muted-foreground">{dateTime(s.incident.startedAt)}</p>}
          </>
        ) : (
          <p className="voice mt-3 text-3xl text-muted-foreground">—</p>
        )}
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
    <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
      <section>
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
      <section>
        <h3 className="hud-label">{t("recentWipes")}</h3>
        {wipes.ok && wipes.data.length > 0 ? (
          <ul className="mt-5 flex flex-col divide-y divide-border">
            {wipes.data.map((w) => (
              <li key={w} className="flex items-center justify-between py-2 font-mono text-sm">
                <span>{dateTime(w)}</span>
                <span aria-hidden className="h-px w-8 bg-primary/60" />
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
  const [t, format, status] = await Promise.all([getTranslations("Servers"), getFormatter(), getServerStatus()]);
  const st = status.ok ? status.data : null;
  const state = st?.state ?? "unknown";
  const tone = STATE_TONE[state];
  const n = (v: number | null | undefined) => (v === null || v === undefined ? "—" : format.number(v));
  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });

  return (
    <div>
      <PageHeader
        image="/backgrounds/servers.webp"
        navKey="servers"
        eyebrow={
          <span className="inline-flex items-center gap-3">
            <span className="relative flex size-2" aria-hidden>
              <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60", tone.dot)} />
              <span className={cn("relative inline-flex size-2 rounded-full", tone.dot)} />
            </span>
            {st?.since ? t("since", { date: dateTime(st.since) }) : t("hero.source")}
          </span>
        }
        title={
          <span className="block text-[clamp(3rem,8vw,7.5rem)]">
            {t.rich(`hero.${state}`, { v: (c) => <Voice className={tone.text}>{c}</Voice> })}
          </span>
        }
        subtitle={
          st && st.players !== null
            ? t.rich("hero.line", {
                players: n(st.players),
                peak: n(st.peak24h),
                n: (c) => <span className="font-mono text-[0.85em] text-foreground not-italic">{c}</span>,
              })
            : undefined
        }
      >
        {st?.stale && <p className="mt-4 text-sm text-hazard">{t("stale")}</p>}
        {st && (
          <div className="mt-12 grid border-t sm:grid-cols-3">
            {(["eu", "us"] as const).map((region, i) => (
              <div key={region} className={cn("border-b py-6 sm:border-b-0", i > 0 && "sm:border-l sm:pl-8", "sm:pr-8")}>
                <p className="eyebrow">
                  {t("freshServers")} · {t(`regions.${region}`)}
                </p>
                <p className={cn("mt-3 font-mono text-5xl tracking-tight tabular-nums md:text-6xl", i > 0 && "text-foreground/60")}>
                  {st.nextFresh[region] ? <Countdown target={st.nextFresh[region]} bare /> : "—"}
                </p>
                {st.nextFresh[region] && <p className="mt-2 font-mono text-xs text-muted-foreground">{dateTime(st.nextFresh[region])}</p>}
              </div>
            ))}
            <div className="py-6 sm:border-l sm:pl-8">
              <p className="eyebrow">{t("peakAll")}</p>
              <p className="mt-3 font-mono text-5xl tracking-tight text-foreground/60 tabular-nums md:text-6xl">{n(st.peakAll)}</p>
              {st.peakAllAt && (
                <p className="mt-2 font-mono text-xs text-muted-foreground">
                  {t("peakAllDate", { date: format.dateTime(new Date(st.peakAllAt), { dateStyle: "medium" }) })}
                </p>
              )}
            </div>
          </div>
        )}
      </PageHeader>

      <div className="mx-auto flex max-w-7xl flex-col gap-20 px-4 py-12 md:py-16">
      <Suspense fallback={<SkeletonBlock className="h-40" />}>
        <Pulse />
      </Suspense>

      <section aria-labelledby="servers-lookup">
        <SectionTitle index="01" id="servers-lookup" title={t("lookup.title")} />
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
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
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { ExternalLinkIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { Voice } from "@/components/common/page-header";
import { SectionTitle } from "@/components/common/section-title";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { FlapCountdown } from "@/components/servers/flap-countdown";
import { HealthStrip } from "@/components/servers/health-strip";
import { PlayersBackdrop } from "@/components/servers/players-backdrop";
import { ServerList } from "@/components/servers/server-list";
import { ServerLookup } from "@/components/servers/server-lookup";
import { VeteranServers } from "@/components/servers/veteran-servers";
import { getActiveServers } from "@/lib/data/game-servers";
import { getPlayerSeries } from "@/lib/data/players";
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

/** «Sala de control»: estado, jugadores ahora con la curva de 24 h detrás y el panel de salidas. */
async function ControlRoom() {
  const [t, tc, format, status, series, servers] = await Promise.all([
    getTranslations("Servers"),
    getTranslations("Common"),
    getFormatter(),
    getServerStatus(),
    getPlayerSeries(),
    getActiveServers(),
  ]);
  const st = status.ok ? status.data : null;
  const state = st?.state ?? "unknown";
  const tone = STATE_TONE[state];
  const n = (v: number | null | undefined) => (v === null || v === undefined ? "—" : format.number(v));
  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });
  const known = (region: "eu" | "us") =>
    servers.ok ? servers.data.filter((g) => g.region === region.toUpperCase()).length : null;

  return (
    <section className="relative isolate overflow-hidden border-b">
      <div aria-hidden className={cn("absolute -top-40 left-1/2 -z-20 size-[60rem] -translate-x-1/2 rounded-full opacity-[0.08] blur-3xl", tone.dot)} />
      <div className="relative isolate">
      {series.ok && <PlayersBackdrop points={series.data["24h"]} />}
      <div className="mx-auto max-w-7xl px-4 pt-14 pb-16 md:pt-20">
        <p className="eyebrow inline-flex items-center gap-3">
          <span className="relative flex size-2" aria-hidden>
            <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60", tone.dot)} />
            <span className={cn("relative inline-flex size-2 rounded-full", tone.dot)} />
          </span>
          {t("control.eyebrow")}
          {st?.since && <span className="text-muted-foreground/70">· {t("since", { date: dateTime(st.since) })}</span>}
        </p>
        <h1 className="mt-5 font-display text-4xl leading-none font-extrabold uppercase md:text-6xl">
          {t.rich(`hero.${state}`, { v: (c) => <Voice className={tone.text}>{c}</Voice> })}
        </h1>
        {st?.stale && <p className="mt-3 text-sm text-hazard">{t("stale")}</p>}

        <div className="mt-10 grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div>
            <p className="font-mono text-[clamp(4.5rem,15vw,13rem)] leading-[0.85] tracking-tighter tabular-nums">{n(st?.players)}</p>
            <p className="voice mt-3 text-2xl text-foreground/75 md:text-3xl">{t("control.now")}</p>
          </div>
          <dl className="grid grid-cols-2 gap-6 border-t pt-5 lg:grid-cols-1 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div>
              <dt className="eyebrow">{t("peak24h")}</dt>
              <dd className="mt-2 font-mono text-3xl tabular-nums">{n(st?.peak24h)}</dd>
            </div>
            <div>
              <dt className="eyebrow">{t("peakAll")}</dt>
              <dd className="mt-2 font-mono text-3xl text-foreground/70 tabular-nums">{n(st?.peakAll)}</dd>
              {st?.peakAllAt && (
                <dd className="mt-1 font-mono text-[11px] text-muted-foreground">
                  {t("peakAllDate", { date: format.dateTime(new Date(st.peakAllAt), { dateStyle: "medium" }) })}
                </dd>
              )}
            </div>
          </dl>
        </div>
        <p className="mt-6 font-mono text-[11px] text-muted-foreground">{t("control.curve")}</p>
      </div>
      </div>

      {/* Panel de salidas */}
      {st && (
        <div className="border-t bg-background/85 backdrop-blur">
          <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="eyebrow text-foreground">{t("control.board")}</h2>
              <p className="font-mono text-[11px] text-muted-foreground">{t("control.boardNote")}</p>
            </div>
            <div className="mt-5 hidden grid-cols-[minmax(0,1fr)_14rem_auto] gap-8 border-b pb-3 md:grid">
              <span className="eyebrow">{t("control.region")}</span>
              <span className="eyebrow">{t("control.departs")}</span>
              <span className="eyebrow text-right">{t("control.left")}</span>
            </div>
            <ul>
              {(["eu", "us"] as const).map((region, i) => {
                const at = st.nextFresh[region];
                const count = known(region);
                return (
                  <li key={region} className="grid grid-cols-1 items-center gap-x-8 gap-y-3 border-b py-6 md:grid-cols-[minmax(0,1fr)_14rem_auto]">
                    <div>
                      <p className="font-display text-4xl leading-none font-extrabold uppercase md:text-5xl">{t(`regions.${region}`)}</p>
                      {count !== null && <p className="mt-2 font-mono text-[11px] text-muted-foreground">{t("control.known", { count })}</p>}
                    </div>
                    <p className="font-mono text-sm text-foreground/80">{at ? dateTime(at) : "—"}</p>
                    <div className="md:justify-self-end">{at ? <FlapCountdown target={at} dim={i > 0} /> : "—"}</div>
                  </li>
                );
              })}
              {/* Veteranos: sin horario oficial todavía */}
              <li className="grid grid-cols-1 items-center gap-x-8 gap-y-3 border-b py-6 md:grid-cols-[minmax(0,1fr)_14rem_auto]">
                <div>
                  <p className="font-display text-4xl leading-none font-extrabold text-foreground/55 uppercase md:text-5xl">
                    {t("veterans.boardName")}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                    {t("veterans.boardSub")} ·{" "}
                    <a href="#veteranos" className="text-primary hover:underline">
                      {t("veterans.boardLink")}
                    </a>
                  </p>
                </div>
                <span aria-hidden className="hidden md:block" />
                <div className="md:justify-self-end">
                  <span className="border border-hazard/50 px-2.5 py-1 font-mono text-xs tracking-widest text-hazard uppercase" title={tc("pendingHint")}>
                    {tc("pending")}
                  </span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

async function Health() {
  const [t, incidents, status] = await Promise.all([getTranslations("Servers"), getIncidents(300), getServerStatus()]);
  if (!incidents.ok) return <LoadError />;
  const until = (status.ok && status.data.updatedAt) || incidents.data[0]?.startedAt;
  if (!until) return null;
  return (
    <section aria-labelledby="servers-health">
      <SectionTitle index="01" id="servers-health" title={t("control.health")} />
      <HealthStrip incidents={incidents.data} until={until} />
    </section>
  );
}

export default async function ServersPage() {
  const t = await getTranslations("Servers");
  return (
    <div>
      <Suspense fallback={<SkeletonBlock className="h-[48rem] w-full" />}>
        <ControlRoom />
      </Suspense>

      <div className="mx-auto flex max-w-7xl flex-col gap-20 px-4 py-14 md:py-20">
      <Suspense fallback={<SkeletonBlock className="h-48" />}>
        <Health />
      </Suspense>
      <Suspense fallback={<SkeletonBlock className="h-40" />}>
        <Pulse />
      </Suspense>

      <VeteranServers index="02" />

      <section aria-labelledby="servers-lookup">
        <SectionTitle index="03" id="servers-lookup" title={t("lookup.title")} />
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
        <SectionTitle index="04" id="servers-list" title={t("list.title")} />
        <p className="-mt-3 mb-5 max-w-3xl text-sm text-muted-foreground">{t("list.intro")}</p>
        <Suspense fallback={<SkeletonBlock className="h-96" />}>
          <CommunityList />
        </Suspense>
      </section>

      <section aria-labelledby="servers-history">
        <SectionTitle index="05" id="servers-history" title={t("historyTitle")} />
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

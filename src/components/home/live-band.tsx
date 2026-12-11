import type { ReactNode } from "react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Countdown } from "@/components/servers/countdown";
import { getServerStatus, ROBRUNSTATUS_URL } from "@/lib/robrunstatus";
import { getCurrentPlayers, STEAM_STORE_URL } from "@/lib/steam";

/** Franja bajo la portada con las cifras en directo. Lo que no llega se marca como pendiente. */
export async function LiveBand() {
  const [t, tt, tc, format, players, status] = await Promise.all([
    getTranslations("Home.live"),
    getTranslations("Ticker"),
    getTranslations("Common"),
    getFormatter(),
    getCurrentPlayers(),
    getServerStatus(),
  ]);
  const s = status.ok ? status.data : null;
  const num = (n: number | null | undefined) => (n === null || n === undefined ? null : format.number(n));

  return (
    <section aria-label={t("title")} className="border-b bg-[oklch(0.09_0.004_60)]">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-4">
        <Stat
          label={
            <>
              <span className="relative flex size-2" aria-hidden>
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-70" />
                <span className="relative inline-flex size-2 rounded-full bg-ok" />
              </span>
              {tt("players")}
            </>
          }
          value={players.ok ? format.number(players.data.count) : null}
          source={{ label: "Steam", href: STEAM_STORE_URL }}
          accent
          pending={tc("pending")}
        />
        <Stat label={tt("peak24h")} value={num(s?.peak24h)} source={{ label: "ROB RUN Status", href: ROBRUNSTATUS_URL }} pending={tc("pending")} />
        <Stat label={tt("peakAll")} value={num(s?.peakAll)} source={{ label: "ROB RUN Status", href: ROBRUNSTATUS_URL }} pending={tc("pending")} />
        <Stat
          label={tt("freshEu")}
          value={s?.nextFresh.eu ? <Countdown target={s.nextFresh.eu} bare /> : null}
          source={{ label: "ROB RUN Status", href: ROBRUNSTATUS_URL }}
          pending={tc("pending")}
        />
      </dl>
    </section>
  );
}

function Stat({
  label,
  value,
  source,
  accent = false,
  pending,
}: {
  label: ReactNode;
  value: ReactNode | null;
  source: { label: string; href: string };
  accent?: boolean;
  pending: string;
}) {
  return (
    <div className="flex flex-col gap-2 border-r border-b px-4 py-5 last:border-r-0 max-lg:[&:nth-child(2n)]:border-r-0 sm:px-6 lg:border-b-0 lg:py-7">
      <dt className="hud-label flex items-center gap-2">{label}</dt>
      <dd className={accent ? "font-display text-4xl leading-none font-black text-primary tabular-nums glow md:text-5xl" : "font-display text-3xl leading-none font-black tabular-nums md:text-4xl"}>
        {value ?? <span className="text-base font-semibold text-muted-foreground">{pending}</span>}
      </dd>
      <dd>
        <a
          href={source.href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase hover:text-primary"
        >
          {source.label}
        </a>
      </dd>
    </div>
  );
}

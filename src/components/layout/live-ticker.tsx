import { getFormatter, getTranslations } from "next-intl/server";
import { getServerStatus } from "@/lib/robrunstatus";
import { LiveTag } from "./live-tag";
import { TickerTrack, type TickerItem } from "./ticker-track";

/** Cinta superior con datos en directo (ROB RUN Status). */
export async function LiveTicker() {
  const [t, ts, format, result] = await Promise.all([
    getTranslations("Ticker"),
    getTranslations("Servers"),
    getFormatter(),
    getServerStatus(),
  ]);
  if (!result.ok) return <TickerShell label={t("live")} />;
  const s = result.data;
  const items: TickerItem[] = [];
  items.push({ label: t("status"), value: ts(`states.${s.state}`), tone: s.state === "ok" ? "ok" : s.state === "unknown" ? undefined : "danger" });
  if (s.players !== null) items.push({ label: t("players"), value: format.number(s.players), tone: "accent" });
  if (s.peak24h !== null) items.push({ label: t("peak24h"), value: format.number(s.peak24h) });
  if (s.nextFresh.eu) items.push({ label: t("freshEu"), countdown: s.nextFresh.eu });
  if (s.nextFresh.us) items.push({ label: t("freshUs"), countdown: s.nextFresh.us });
  if (s.peakAll !== null) items.push({ label: t("peakAll"), value: format.number(s.peakAll) });
  if (s.reportsLast15 !== null) items.push({ label: t("reports"), value: format.number(s.reportsLast15) });
  return <TickerTrack label={t("live")} items={items} />;
}

/** Cinta vacía mientras cargan los datos o si no responden. */
export function TickerShell({ label }: { label: string }) {
  return (
    <div className="flex h-8 items-center border-b bg-black/80">
      <LiveTag label={label} />
    </div>
  );
}

"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { GameServer } from "@/lib/data/game-servers";
import { normalize } from "@/lib/text";
import { cn } from "@/lib/utils";

const PAGE = 50;
const WEEK_MS = 7 * 24 * 3600 * 1000;
type Region = "all" | "EU" | "US";
type Sort = "newest" | "wipe";

// Un único reloj para toda la lista (cada 30 s); en el servidor no hay hora.
const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
const nowTick = () => Math.floor(Date.now() / 30_000) * 30_000;

/** "3 d 4 h", "5 h 12 min" o "8 min". */
function useSpan() {
  const t = useTranslations("Servers.list");
  return (ms: number) => {
    const m = Math.max(0, Math.floor(ms / 60_000));
    const d = Math.floor(m / 1440);
    const h = Math.floor((m % 1440) / 60);
    if (d > 0) return t("spanDays", { d, h });
    if (h > 0) return t("spanHours", { h, m: m % 60 });
    return t("spanMinutes", { m });
  };
}

/** Lista comunitaria de servidores: los que se han buscado en la web y aún no han hecho wipe. */
export function ServerList({ servers }: { servers: GameServer[] }) {
  const t = useTranslations("Servers.list");
  const span = useSpan();
  const now = useSyncExternalStore(subscribe, nowTick, () => null);
  const [region, setRegion] = useState<Region>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [shown, setShown] = useState(PAGE);

  const live = useMemo(
    () => (now === null ? servers : servers.filter((s) => new Date(s.next_wipe_at).getTime() > now)),
    [servers, now],
  );
  const counts = { all: live.length, EU: live.filter((s) => s.region === "EU").length, US: live.filter((s) => s.region === "US").length };

  const visible = useMemo(() => {
    const q = normalize(query).replace(/\s+/g, "");
    return live
      .filter((s) => (region === "all" || s.region === region) && (!q || normalize(s.id).replace(/\s+/g, "").includes(q)))
      .sort((a, b) =>
        sort === "newest"
          ? b.opened_at.localeCompare(a.opened_at)
          : a.next_wipe_at.localeCompare(b.next_wipe_at),
      );
  }, [live, region, query, sort]);

  if (servers.length === 0) {
    return <p className="border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div role="group" aria-label={t("region")} className="flex gap-2">
          {(["all", "EU", "US"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={region === r}
              onClick={() => setRegion(r)}
              className={cn(
                "flex items-center gap-3 border px-4 py-2 font-heading text-sm font-semibold tracking-wider uppercase transition-colors",
                region === r ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span aria-hidden className={cn("h-4 w-1", region === r ? "bg-primary" : "bg-border")} />
              {r === "all" ? t("all") : r}
              <span className="font-mono text-xs text-primary">{counts[r]}</span>
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="server-filter" className="sr-only">
            {t("search")}
          </label>
          <input
            id="server-filter"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(PAGE);
            }}
            placeholder={t("search")}
            className="h-10 w-full border bg-black/40 pr-3 pl-10 font-mono text-sm uppercase placeholder:text-muted-foreground/60 placeholder:normal-case focus-visible:border-primary focus-visible:outline-none"
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="hud-label">{t("sort")}</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="h-10 border bg-black/40 px-2 text-sm focus-visible:border-primary focus-visible:outline-none"
          >
            <option value="newest">{t("sortNewest")}</option>
            <option value="wipe">{t("sortWipe")}</option>
          </select>
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="border border-dashed p-6 text-center text-sm text-muted-foreground">{t("noResults")}</p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          <li aria-hidden className="hud-label hidden grid-cols-[8rem_1fr_9rem_9rem] gap-4 px-5 py-1 md:grid">
            <span>{t("id")}</span>
            <span>{t("life")}</span>
            <span>{t("age")}</span>
            <span className="text-right">{t("wipeIn")}</span>
          </li>
          {visible.slice(0, shown).map((s) => {
            const opened = new Date(s.opened_at).getTime();
            const wipe = new Date(s.next_wipe_at).getTime();
            const pct = now === null ? 0 : Math.min(100, Math.max(0, ((now - opened) / (wipe - opened || WEEK_MS)) * 100));
            const soon = now !== null && wipe - now < 24 * 3600 * 1000;
            const fresh = now !== null && now - opened < 6 * 3600 * 1000;
            return (
              <li
                key={s.id}
                className="relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border bg-card/80 py-3 pr-5 pl-6 transition-colors hover:border-primary/40 md:grid-cols-[8rem_1fr_9rem_9rem]"
              >
                <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", soon ? "bg-danger" : fresh ? "bg-ok" : "bg-primary")} />
                <span className="flex items-center gap-2 font-mono text-base font-semibold">
                  {s.id}
                  {fresh && <span className="border border-ok/50 px-1 text-[10px] text-ok uppercase">{t("new")}</span>}
                </span>
                <span className="order-last col-span-2 flex items-center gap-3 md:order-none md:col-span-1">
                  <span className="h-2 flex-1 bg-black/50 p-px" role="img" aria-label={t("lifeLabel", { pct: Math.round(pct) })}>
                    <span className={cn("block h-full", soon ? "bg-danger" : "hazard")} style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-10 text-right font-mono text-xs text-muted-foreground">{now === null ? "" : `${Math.round(pct)}%`}</span>
                </span>
                <span className="hidden text-sm text-muted-foreground md:block">{now === null ? "—" : t("ago", { span: span(now - opened) })}</span>
                <span className={cn("text-right font-display text-xl leading-none font-black tabular-nums", soon ? "text-danger" : "text-primary")}>
                  {now === null ? "—" : span(wipe - now)}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {shown < visible.length && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="mx-auto border px-5 py-2 font-heading text-sm font-semibold tracking-wider uppercase transition-colors hover:border-primary/60 hover:text-primary"
        >
          {t("showMore", { count: Math.min(PAGE, visible.length - shown) })}
        </button>
      )}
    </div>
  );
}

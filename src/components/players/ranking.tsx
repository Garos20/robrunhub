import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getRanking } from "@/lib/data/steam-players";
import { RANKING_PAGE_SIZE, type SteamPlayer } from "@/lib/types/steam-players";
import { cn } from "@/lib/utils";
import { PlayerAvatar } from "./player-avatar";

export async function Ranking({ page }: { page: number }) {
  const [t, format, result] = await Promise.all([getTranslations("Players"), getFormatter(), getRanking(page)]);
  if (!result.ok) return <LoadError />;
  const { players, total } = result.data;
  const pages = Math.max(1, Math.ceil(total / RANKING_PAGE_SIZE));
  const hours = (p: SteamPlayer) => t("hoursValue", { hours: (p.playtime_minutes ?? 0) / 60 });

  if (total === 0) {
    return <p className="border border-dashed p-8 text-center text-sm text-muted-foreground">{t("rankingEmpty")}</p>;
  }

  const offset = (page - 1) * RANKING_PAGE_SIZE;
  const podium = page === 1 ? players.slice(0, 3) : [];
  const rest = page === 1 ? players.slice(3) : players;

  const top = Math.max(1, ...players.map((p) => p.playtime_minutes ?? 0));

  return (
    <div className="flex flex-col gap-10">
      <p className="font-mono text-xs text-muted-foreground uppercase">{t("trackedCount", { count: format.number(total) })}</p>

      {podium.length > 0 && (
        <ol className="grid border-y md:grid-cols-3">
          {podium.map((p, i) => (
            <li key={p.steam_id} className={cn("border-b md:border-b-0", i > 0 && "md:border-l")}>
              <Link href={`/players/${p.steam_id}`} className="group flex items-center gap-5 py-6 md:px-6 md:first:pl-0">
                <span className={cn("voice w-12 shrink-0 text-7xl leading-none", i === 0 ? "text-primary" : "text-foreground/70")}>
                  {i + 1}
                </span>
                <PlayerAvatar
                  src={p.avatar_url}
                  name={p.persona_name}
                  className={cn("size-14 shrink-0 grayscale transition-[filter] group-hover:grayscale-0", i === 0 && "ring-1 ring-primary ring-offset-2 ring-offset-background")}
                />
                <span className="min-w-0">
                  <span className="block truncate font-display text-2xl leading-none font-bold uppercase group-hover:text-primary">
                    {p.persona_name}
                  </span>
                  <span className="mt-2 block font-mono text-sm text-muted-foreground tabular-nums">{hours(p)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}

      {rest.length > 0 && (
        <ol className="border-t">
          <li className="eyebrow hidden grid-cols-[4rem_minmax(0,1fr)_minmax(0,1fr)_7rem_7rem] gap-4 border-b py-3 sm:grid">
            <span>{t("rank")}</span>
            <span>{t("player")}</span>
            <span />
            <span className="text-right">{t("hours")}</span>
            <span className="text-right">{t("last2Weeks")}</span>
          </li>
          {rest.map((p, i) => {
            const rank = offset + (page === 1 ? 3 : 0) + i + 1;
            const pct = Math.min(100, ((p.playtime_minutes ?? 0) / top) * 100);
            return (
              <li key={p.steam_id} className="border-b">
                <Link
                  href={`/players/${p.steam_id}`}
                  className="group grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-4 py-3 transition-colors hover:bg-white/[0.02] sm:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1fr)_7rem_7rem]"
                >
                  <span className="font-mono text-sm text-muted-foreground tabular-nums">{t("rankValue", { rank })}</span>
                  <span className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar src={p.avatar_url} name={p.persona_name} className="size-8 shrink-0 grayscale group-hover:grayscale-0" />
                    <span className="truncate group-hover:text-primary">{p.persona_name}</span>
                  </span>
                  <span aria-hidden className="hidden h-px bg-white/10 sm:block">
                    <span className="block h-px bg-primary/70" style={{ width: `${pct.toFixed(2)}%` }} />
                  </span>
                  <span className="text-right font-mono text-sm tabular-nums">{hours(p)}</span>
                  <span className="hidden text-right font-mono text-sm text-muted-foreground tabular-nums sm:block">
                    {t("hoursValue", { hours: (p.playtime_2weeks_minutes ?? 0) / 60 })}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-between gap-3 text-sm">
          {page > 1 ? (
            <Button variant="outline" size="sm" render={<Link href={{ pathname: "/players", query: { page: page - 1 } }} />} nativeButton={false}>
              <ChevronLeftIcon />
              {t("previous")}
            </Button>
          ) : (
            <span />
          )}
          <span className="font-mono text-xs text-muted-foreground uppercase">{t("page", { page, pages })}</span>
          {page < pages ? (
            <Button variant="outline" size="sm" render={<Link href={{ pathname: "/players", query: { page: page + 1 } }} />} nativeButton={false}>
              {t("next")}
              <ChevronRightIcon />
            </Button>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

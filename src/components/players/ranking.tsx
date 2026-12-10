import { ChevronLeftIcon, ChevronRightIcon, CrownIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getRanking } from "@/lib/data/steam-players";
import { RANKING_PAGE_SIZE, type SteamPlayer } from "@/lib/types/steam-players";
import { cn } from "@/lib/utils";
import { PlayerAvatar } from "./player-avatar";

// Podio: el 1.º en el centro y más alto.
const PODIUM = [
  { place: 2, order: "order-1", height: "sm:pt-10", tone: "text-zinc-300", ring: "ring-zinc-300/60" },
  { place: 1, order: "order-2", height: "", tone: "text-primary", ring: "ring-primary" },
  { place: 3, order: "order-3", height: "sm:pt-16", tone: "text-amber-700", ring: "ring-amber-700/70" },
] as const;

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

  return (
    <div className="flex flex-col gap-6">
      <p className="font-mono text-xs text-muted-foreground uppercase">{t("trackedCount", { count: format.number(total) })}</p>

      {podium.length > 0 && (
        <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4">
          {PODIUM.map(({ place, order, height, tone, ring }) => {
            const p = podium[place - 1];
            if (!p) return <li key={place} className={order} />;
            return (
              <li key={p.steam_id} className={cn(order, height)}>
                <Link
                  href={`/players/${p.steam_id}`}
                  className="hud-panel group flex flex-col items-center gap-2 px-2 pt-5 pb-4 text-center transition-colors hover:border-primary/50 sm:gap-3 sm:pt-7"
                >
                  {place === 1 && <CrownIcon className="size-6 text-primary" aria-hidden />}
                  <PlayerAvatar
                    src={p.avatar_url}
                    name={p.persona_name}
                    className={cn("ring-2 ring-offset-2 ring-offset-card", ring, place === 1 ? "size-16 sm:size-24" : "size-12 sm:size-16")}
                  />
                  <span className={cn("font-display text-3xl leading-none font-black sm:text-5xl", tone)}>
                    {t("rankValue", { rank: place })}
                  </span>
                  <span className="w-full truncate text-sm font-semibold group-hover:text-primary">{p.persona_name}</span>
                  <span className="font-display text-xl leading-none font-black tabular-nums sm:text-3xl">{hours(p)}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      {rest.length > 0 && (
        <ol className="hud-panel divide-y divide-border overflow-hidden">
          <li className="hud-label grid grid-cols-[3.5rem_1fr_auto] gap-3 px-4 py-2.5 sm:grid-cols-[4rem_1fr_8rem_8rem]">
            <span>{t("rank")}</span>
            <span>{t("player")}</span>
            <span className="text-right">{t("hours")}</span>
            <span className="hidden text-right sm:block">{t("last2Weeks")}</span>
          </li>
          {rest.map((p, i) => {
            const rank = offset + (page === 1 ? 3 : 0) + i + 1;
            return (
              <li key={p.steam_id}>
                <Link
                  href={`/players/${p.steam_id}`}
                  className="group grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-primary/5 sm:grid-cols-[4rem_1fr_8rem_8rem]"
                >
                  <span className="font-mono text-sm text-muted-foreground tabular-nums">{t("rankValue", { rank })}</span>
                  <span className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar src={p.avatar_url} name={p.persona_name} className="size-8" />
                    <span className="truncate font-medium group-hover:text-primary">{p.persona_name}</span>
                  </span>
                  <span className="text-right font-semibold tabular-nums">{hours(p)}</span>
                  <span className="hidden text-right text-sm text-muted-foreground tabular-nums sm:block">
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

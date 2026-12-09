import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getRanking } from "@/lib/data/steam-players";
import { RANKING_PAGE_SIZE } from "@/lib/types/steam-players";
import { cn } from "@/lib/utils";
import { PlayerAvatar } from "./player-avatar";

export async function Ranking({ page }: { page: number }) {
  const [t, result] = await Promise.all([getTranslations("Players"), getRanking(page)]);
  if (!result.ok) return <LoadError />;
  const { players, total } = result.data;
  const pages = Math.max(1, Math.ceil(total / RANKING_PAGE_SIZE));

  if (total === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        {t("rankingEmpty")}
      </p>
    );
  }

  const offset = (page - 1) * RANKING_PAGE_SIZE;
  return (
    <div className="flex flex-col gap-4">
      <ol className="divide-y overflow-hidden rounded-xl border bg-card">
        <li className="grid grid-cols-[3rem_1fr_auto] gap-3 px-4 py-2 text-xs text-muted-foreground sm:grid-cols-[3rem_1fr_8rem_8rem]">
          <span>{t("rank")}</span>
          <span>{t("player")}</span>
          <span className="text-right">{t("hours")}</span>
          <span className="hidden text-right sm:block">{t("last2Weeks")}</span>
        </li>
        {players.map((p, i) => {
          const rank = offset + i + 1;
          return (
            <li key={p.steam_id}>
              <Link
                href={`/players/${p.steam_id}`}
                className="grid grid-cols-[3rem_1fr_auto] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/40 sm:grid-cols-[3rem_1fr_8rem_8rem]"
              >
                <span
                  className={cn(
                    "font-heading text-lg tabular-nums",
                    rank <= 3 ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {t("rankValue", { rank })}
                </span>
                <span className="flex min-w-0 items-center gap-3">
                  <PlayerAvatar src={p.avatar_url} name={p.persona_name} className="size-8" />
                  <span className="truncate font-medium">{p.persona_name}</span>
                </span>
                <span className="text-right font-semibold tabular-nums">
                  {t("hoursValue", { hours: (p.playtime_minutes ?? 0) / 60 })}
                </span>
                <span className="hidden text-right text-sm text-muted-foreground tabular-nums sm:block">
                  {t("hoursValue", { hours: (p.playtime_2weeks_minutes ?? 0) / 60 })}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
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
          <span className="text-muted-foreground">{t("page", { page, pages })}</span>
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

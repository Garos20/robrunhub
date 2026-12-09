import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { PlayerAvatar } from "@/components/players/player-avatar";
import { PlaytimeChart } from "@/components/players/playtime-chart";
import { Link } from "@/i18n/navigation";
import { getPlayerProfile } from "@/lib/data/steam-players";

type Props = PageProps<"/[locale]/players/[steamId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { steamId } = await params;
  const [t, result] = await Promise.all([getTranslations("Players"), getPlayerProfile(steamId)]);
  if (!result.ok || !result.data) return { title: t("title") };
  const { player } = result.data;
  return {
    title: player.persona_name,
    description: `${t("totalHours")}: ${t("hoursValue", { hours: (player.playtime_minutes ?? 0) / 60 })}`,
  };
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-lg font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

async function Profile({ params }: Pick<Props, "params">) {
  const { steamId } = await params;
  const [t, format, result] = await Promise.all([
    getTranslations("Players"),
    getFormatter(),
    getPlayerProfile(steamId),
  ]);
  if (!result.ok) return <LoadError />;
  if (!result.data) notFound();
  const { player, snapshots, rank } = result.data;
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium" });
  const played = (player.playtime_minutes ?? 0) > 0;

  return (
    <article className="flex flex-col gap-6">
      <header className="flex items-center gap-4">
        <PlayerAvatar src={player.avatar_url} name={player.persona_name} className="size-16 md:size-20" />
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-bold md:text-5xl">{player.persona_name}</h1>
          {player.profile_url && (
            <a
              href={player.profile_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
            >
              {t("viewOnSteam")}
              <ExternalLinkIcon className="size-3.5" aria-hidden />
            </a>
          )}
        </div>
      </header>

      {!played && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{t("notPlayed")}</p>
      )}

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t("totalHours")}>{t("hoursValue", { hours: (player.playtime_minutes ?? 0) / 60 })}</Stat>
        <Stat label={t("last2Weeks")}>{t("hoursValue", { hours: (player.playtime_2weeks_minutes ?? 0) / 60 })}</Stat>
        <Stat label={t("rankInRanking")}>{played && rank !== null ? t("rankValue", { rank }) : "—"}</Stat>
        <Stat label={t("accountCreated")}>{player.account_created_at ? date(player.account_created_at) : "—"}</Stat>
      </dl>

      <PlaytimeChart snapshots={snapshots} />

      <p className="text-xs text-muted-foreground">
        {t("trackedSince")}: {date(player.first_seen_at)} · {t("lastUpdate")}: {date(player.last_checked_at)}
      </p>
    </article>
  );
}

export default async function PlayerPage({ params }: Props) {
  const t = await getTranslations("Players");
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10 md:py-14">
      <Link
        href="/players"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t("back")}
      </Link>
      <Suspense fallback={<SkeletonBlock className="h-96" />}>
        <Profile params={params} />
      </Suspense>
    </div>
  );
}

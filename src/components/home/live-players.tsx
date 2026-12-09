import { ExternalLinkIcon, UsersIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { getCurrentPlayers, STEAM_STORE_URL } from "@/lib/steam";

export async function LivePlayers() {
  const [t, tc, format, result] = await Promise.all([
    getTranslations("LivePlayers"),
    getTranslations("Common"),
    getFormatter(),
    getCurrentPlayers(),
  ]);

  return (
    <section className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <span className="relative flex size-2.5" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
        </span>
        <h2 className="font-sans text-sm font-medium tracking-normal normal-case">{t("title")}</h2>
      </div>
      {result.ok ? (
        <p className="flex items-baseline gap-3">
          <UsersIcon className="size-7 shrink-0 self-center text-primary" aria-hidden />
          <span className="font-heading text-5xl font-bold tabular-nums md:text-6xl">
            {format.number(result.data.count)}
          </span>
        </p>
      ) : (
        <p className="text-muted-foreground">{t("unavailable")}</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{t("hint")}</span>
        <a
          href={STEAM_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-primary"
        >
          {tc("openSteam")}
          <ExternalLinkIcon className="size-3" aria-hidden />
        </a>
      </div>
    </section>
  );
}

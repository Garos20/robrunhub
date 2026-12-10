import { ExternalLinkIcon } from "lucide-react";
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
    <section className="hud-panel flex flex-col gap-5 p-6 backdrop-blur-md [--panel-bg:oklch(0.08_0_0/0.72)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="hud-label flex items-center gap-2 text-foreground">
          <span className="relative flex size-2.5" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-70" />
            <span className="relative inline-flex size-2.5 rounded-full bg-ok" />
          </span>
          {t("title")}
        </h2>
        <span className="font-mono text-[10px] text-muted-foreground uppercase">{t("hint")}</span>
      </div>
      {result.ok ? (
        <p className="font-display text-7xl leading-none font-black text-primary tabular-nums glow md:text-8xl">
          {format.number(result.data.count)}
        </p>
      ) : (
        <p className="text-muted-foreground">{t("unavailable")}</p>
      )}
      {/* Medidor decorativo de señal */}
      <div aria-hidden className="flex h-6 items-end gap-1">
        {Array.from({ length: 24 }, (_, i) => (
          <span
            key={i}
            className="w-full bg-primary/70"
            style={{ height: `${30 + ((i * 37) % 70)}%`, opacity: 0.25 + (i / 24) * 0.75 }}
          />
        ))}
      </div>
      <a
        href={STEAM_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-fit items-center gap-1.5 font-heading text-sm font-semibold tracking-wider text-muted-foreground uppercase hover:text-primary"
      >
        {tc("openSteam")}
        <ExternalLinkIcon className="size-3.5" aria-hidden />
      </a>
    </section>
  );
}

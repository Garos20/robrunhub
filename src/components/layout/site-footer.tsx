import { ArrowUpRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { mainNav } from "@/config/nav";
import { Link } from "@/i18n/navigation";
import { GAME_DATA_VERSION, ROBRUNWIKI_HOME } from "@/lib/game-version";
import { ROBRUNSTATUS_URL } from "@/lib/robrunstatus";
import { STEAM_STORE_URL } from "@/lib/steam";
import { Logo } from "./logo";

export async function SiteFooter() {
  const [t, tn] = await Promise.all([getTranslations("Footer"), getTranslations("Nav")]);
  const sources = [
    { label: t("sources.steam"), href: STEAM_STORE_URL },
    { label: t("sources.wiki"), href: ROBRUNWIKI_HOME },
    { label: t("sources.status"), href: ROBRUNSTATUS_URL },
  ];

  return (
    <footer className="relative mt-24 overflow-hidden border-t bg-black/40">
      <div aria-hidden className="hazard h-2" />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-[1.6fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <Logo size="lg" />
          <p className="max-w-sm text-sm text-muted-foreground">{t("tagline")}</p>
        </div>
        <div>
          <h2 className="hud-label text-primary">{t("sections")}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-1">
            {mainNav.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="font-heading text-sm font-semibold tracking-wider text-foreground/80 uppercase hover:text-primary"
                >
                  {tn(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="hud-label text-primary">{t("dataSources")}</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {sources.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1 text-sm text-foreground/80 hover:text-primary"
                >
                  {s.label}
                  <ArrowUpRightIcon className="size-3.5 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="relative border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p className="font-mono uppercase">
            {t("copyright")} · {t("dataVersion", { version: GAME_DATA_VERSION })}
          </p>
          <p className="max-w-xl md:text-right">{t("disclaimer")}</p>
        </div>
      </div>
      <p
        aria-hidden
        className="pointer-events-none absolute right-0 -bottom-[0.18em] left-0 text-center font-display text-[22vw] leading-none font-black text-foreground/[0.025] uppercase select-none"
      >
        {t("watermark")}
      </p>
    </footer>
  );
}

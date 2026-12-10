import { ArrowUpRightIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { SectionTitle } from "@/components/common/section-title";
import { getSteamNews } from "@/lib/steam";
import { cn } from "@/lib/utils";

export async function NewsList() {
  const [t, format, result] = await Promise.all([
    getTranslations("News"),
    getFormatter(),
    getSteamNews(6),
  ]);

  return (
    <section aria-labelledby="home-news">
      <SectionTitle index="03" id="home-news" title={t("title")} />
      {!result.ok ? (
        <LoadError />
      ) : result.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {result.data.map((item, i) => {
            const lead = i === 0;
            return (
              <li key={item.id} className={cn(lead && "md:col-span-2 lg:row-span-2")}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "hud-panel group flex h-full flex-col gap-3 p-5 transition-colors hover:border-primary/40",
                    lead && "p-6 md:p-8",
                    lead && "[--panel-bg:oklch(0.17_0.03_75)]",
                  )}
                >
                  <span className="flex items-center gap-3">
                    <time dateTime={item.date} className="font-mono text-xs text-primary uppercase">
                      {format.dateTime(new Date(item.date), { dateStyle: "medium" })}
                    </time>
                    {lead && <span className="hazard h-2 w-10" aria-hidden />}
                    {lead && <span className="hud-label text-foreground">{t("latest")}</span>}
                  </span>
                  <span
                    className={cn(
                      "leading-tight font-bold group-hover:text-primary",
                      lead ? "font-display text-4xl font-black uppercase md:text-5xl" : "font-heading text-xl uppercase",
                    )}
                  >
                    {item.title}
                  </span>
                  {item.excerpt && (
                    <span className={cn("text-sm text-muted-foreground", lead ? "line-clamp-6 md:text-base" : "line-clamp-3")}>
                      {item.excerpt}
                    </span>
                  )}
                  <span className="mt-auto inline-flex items-center gap-1 pt-2 font-heading text-sm font-semibold tracking-wider text-primary uppercase">
                    {t("readMore")}
                    <ArrowUpRightIcon className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

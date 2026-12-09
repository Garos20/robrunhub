import { ExternalLinkIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { getSteamNews } from "@/lib/steam";

export async function NewsList() {
  const [t, format, result] = await Promise.all([
    getTranslations("News"),
    getFormatter(),
    getSteamNews(6),
  ]);

  return (
    <section>
      <h2 className="text-xl font-semibold uppercase">{t("title")}</h2>
      <div className="mt-4">
        {!result.ok ? (
          <LoadError />
        ) : result.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {result.data.map((item) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-colors hover:border-primary/50"
                >
                  <time dateTime={item.date} className="text-xs text-muted-foreground">
                    {format.dateTime(new Date(item.date), { dateStyle: "medium" })}
                  </time>
                  <span className="mt-1 font-semibold leading-snug group-hover:text-primary">
                    {item.title}
                  </span>
                  {item.excerpt && (
                    <span className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                      {item.excerpt}
                    </span>
                  )}
                  <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs text-primary">
                    {t("readMore")}
                    <ExternalLinkIcon className="size-3" aria-hidden />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

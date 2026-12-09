import { ArrowRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LivePlayers } from "@/components/home/live-players";
import { NewsList } from "@/components/home/news-list";
import { PlayerHistory } from "@/components/home/player-history";
import { Suspense } from "react";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { Link } from "@/i18n/navigation";

const sections = [
  { key: "players", href: "/players" },
  { key: "servers", href: "/servers" },
  { key: "weapons", href: "/weapons" },
  { key: "compare", href: "/compare" },
  { key: "heists", href: "/heists" },
] as const;

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10 md:py-14">
      <section className="max-w-3xl">
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          {t("Home.eyebrow")}
        </p>
        <h1 className="mt-3 text-4xl font-bold uppercase md:text-6xl">{t("Home.title")}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{t("Home.subtitle")}</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Suspense fallback={<SkeletonBlock className="h-48" />}>
          <LivePlayers />
        </Suspense>
        <div className="min-w-0 lg:col-span-2">
          <Suspense fallback={<SkeletonBlock className="h-80" />}>
            <PlayerHistory />
          </Suspense>
        </div>
      </div>

      <Suspense fallback={<SkeletonBlock className="h-56" />}>
        <NewsList />
      </Suspense>

      <section>
        <h2 className="text-xl font-semibold uppercase">{t("Home.sectionsTitle")}</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((s) => (
            <li key={s.key}>
              <Link
                href={s.href}
                className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-colors hover:border-primary/50"
              >
                <span className="flex items-center justify-between">
                  <span className="font-heading text-lg tracking-wide uppercase">
                    {t(`Nav.${s.key}`)}
                  </span>
                  <ArrowRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </span>
                <span className="mt-2 text-sm text-muted-foreground">
                  {t(`Home.${s.key}Description`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

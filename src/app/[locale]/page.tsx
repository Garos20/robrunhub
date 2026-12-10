import Image from "next/image";
import { ArrowRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LivePlayers } from "@/components/home/live-players";
import { NewsList } from "@/components/home/news-list";
import { PlayerHistory } from "@/components/home/player-history";
import { Suspense } from "react";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { Link } from "@/i18n/navigation";

const sections = [
  { key: "items", href: "/items", image: "/backgrounds/items.webp" },
  { key: "weapons", href: "/weapons", image: "/backgrounds/weapons.webp" },
  { key: "heists", href: "/heists", image: "/backgrounds/heists.webp" },
  { key: "compare", href: "/compare", image: "/backgrounds/weapons.webp" },
  { key: "players", href: "/players", image: "/backgrounds/players.webp" },
  { key: "servers", href: "/servers", image: "/backgrounds/servers.webp" },
] as const;

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10 md:py-14">
      <section className="relative -mx-4 -mt-10 overflow-hidden px-4 pt-40 pb-10 md:-mt-14 md:rounded-b-3xl md:px-10 md:pt-56">
        <Image src="/backgrounds/home.webp" alt="" fill priority unoptimized sizes="100vw" className="object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/0" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-background/85 via-background/20 to-transparent" />
        <div className="relative max-w-3xl">
          <p className="text-sm font-semibold tracking-widest text-primary uppercase">{t("Home.eyebrow")}</p>
          <h1 className="mt-3 text-4xl font-bold uppercase drop-shadow-lg md:text-7xl">{t("Home.title")}</h1>
          <p className="mt-4 text-lg text-foreground/80 [text-shadow:0_1px_8px_rgb(0_0_0/0.8)]">{t("Home.subtitle")}</p>
        </div>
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
                className="group relative flex h-full min-h-40 flex-col justify-end overflow-hidden rounded-2xl border p-5 transition-colors hover:border-primary/50"
              >
                <Image
                  src={s.image}
                  alt=""
                  fill
                  unoptimized
                  sizes="(min-width: 1024px) 33vw, 100vw"
                  className="object-cover opacity-60 transition-all duration-500 group-hover:scale-105 group-hover:opacity-80"
                />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/10" />
                <span className="relative flex items-center justify-between">
                  <span className="font-heading text-lg tracking-wide uppercase">
                    {t(`Nav.${s.key}`)}
                  </span>
                  <ArrowRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </span>
                <span className="relative mt-1 text-sm text-muted-foreground">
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

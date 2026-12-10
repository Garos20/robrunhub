import Image from "next/image";
import { TrailerVideo } from "@/components/common/trailer-video";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SectionTitle } from "@/components/common/section-title";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { LivePlayers } from "@/components/home/live-players";
import { NewsList } from "@/components/home/news-list";
import { PlayerHistory } from "@/components/home/player-history";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

// Mosaico de secciones: 4 columnas × 3 filas en escritorio.
const sections = [
  { key: "items", href: "/items", image: "/backgrounds/items.webp", span: "lg:col-span-2 lg:row-span-2", big: true },
  { key: "weapons", href: "/weapons", image: "/backgrounds/weapons.webp", span: "lg:col-span-2" },
  { key: "heists", href: "/heists", image: "/backgrounds/heists.webp", span: "" },
  { key: "compare", href: "/compare", image: "/backgrounds/home.webp", span: "" },
  { key: "players", href: "/players", image: "/backgrounds/players.webp", span: "lg:col-span-2" },
  { key: "servers", href: "/servers", image: "/backgrounds/servers.webp", span: "lg:col-span-2" },
] as const;

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <div>
      {/* Portada a sangre: tráiler oficial en bucle (la captura del juego hace de póster) */}
      <section className="relative isolate overflow-hidden border-b">
        <Image src="/backgrounds/home.webp" alt="" fill priority unoptimized sizes="100vw" className="-z-10 object-cover" />
        <TrailerVideo clip="home" sound className="-z-10" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-background/45 lg:hidden" />
        <div aria-hidden className="absolute inset-0 -z-10 scanlines opacity-30" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/40 to-background/10" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-background/95 via-background/55 to-transparent" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_40%,oklch(0_0_0/0.7))]" />

        <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-20 pb-12 md:pt-24 lg:grid-cols-[1.8fr_1fr] lg:items-end lg:pb-20">
          <div>
            <p className="flex items-center gap-3">
              <span aria-hidden className="hazard h-3 w-10" />
              <span className="hud-label text-primary">{t("Home.eyebrow")}</span>
            </p>
            <h1 className="mt-5 text-[3.6rem] leading-[0.86] font-black uppercase drop-shadow-[0_4px_24px_rgb(0_0_0/0.8)] sm:text-7xl lg:text-[6.5rem] xl:text-[7.5rem]">
              {t.rich("Home.title", { hl: (c) => <span className="text-primary glow">{c}</span> })}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-foreground/80 [text-shadow:0_1px_10px_rgb(0_0_0/0.9)]">
              {t("Home.subtitle")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/items"
                className="hud-cut group inline-flex items-center gap-2 bg-primary px-6 py-3.5 font-heading text-base font-bold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-hazard"
              >
                {t("Home.ctaPrimary")}
                <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <Link
                href="/servers"
                className="hud-cut inline-flex items-center gap-2 bg-foreground/10 px-6 py-3.5 font-heading text-base font-bold tracking-[0.12em] uppercase backdrop-blur transition-colors hover:bg-foreground/20"
              >
                {t("Home.ctaSecondary")}
              </Link>
            </div>
          </div>
          <Suspense fallback={<SkeletonBlock className="h-64" />}>
            <LivePlayers />
          </Suspense>
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl flex-col gap-20 px-4 py-16 md:py-20">
        <section aria-labelledby="home-activity">
          <SectionTitle index="01" id="home-activity" title={t("Home.activityTitle")} />
          <Suspense fallback={<SkeletonBlock className="h-80" />}>
            <PlayerHistory />
          </Suspense>
        </section>

        <section aria-labelledby="home-sections">
          <SectionTitle index="02" id="home-sections" title={t("Home.sectionsTitle")} />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[repeat(3,13.5rem)]">
            {sections.map((s, i) => {
              const big = "big" in s && s.big;
              return (
                <li key={s.key} className={cn("min-h-52", s.span)}>
                  <Link
                    href={s.href}
                    className="hud-panel group relative flex h-full flex-col justify-between overflow-hidden p-5 [--panel-bg:oklch(0.1_0_0)] md:p-6"
                  >
                    <Image
                      src={s.image}
                      alt=""
                      fill
                      unoptimized
                      sizes={big ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 100vw"}
                      className="object-cover opacity-45 grayscale-[60%] transition-all duration-700 group-hover:scale-105 group-hover:opacity-70 group-hover:grayscale-0"
                    />
                    <span aria-hidden className="absolute inset-0 scanlines opacity-40" />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/10" />
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:animate-[sweep_0.9s_ease-out] group-hover:opacity-100"
                    />
                    <span
                      aria-hidden
                      className="relative font-display text-5xl leading-none font-black text-transparent [-webkit-text-stroke:1px_oklch(1_0_0/0.35)] transition-colors group-hover:[-webkit-text-stroke-color:var(--primary)]"
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="relative">
                      <span className="flex items-end justify-between gap-3">
                        <span className={cn("font-display leading-none font-black uppercase", big ? "text-5xl md:text-6xl" : "text-3xl md:text-4xl")}>
                          {t(`Nav.${s.key}`)}
                        </span>
                        <span className="hud-cut grid size-10 shrink-0 place-items-center bg-foreground/10 transition-colors [--cut:6px] group-hover:bg-primary group-hover:text-primary-foreground">
                          <ArrowUpRightIcon className="size-5" aria-hidden />
                        </span>
                      </span>
                      <span className={cn("mt-2 block max-w-md text-muted-foreground", big ? "text-base" : "text-sm")}>
                        {t(`Home.${s.key}Description`)}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <Suspense fallback={<SkeletonBlock className="h-56" />}>
          <NewsList />
        </Suspense>
      </div>
    </div>
  );
}

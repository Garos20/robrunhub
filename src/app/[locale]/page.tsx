import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowRightIcon, ArrowUpRightIcon, DatabaseIcon, RadioIcon, ShieldCheckIcon, SmartphoneIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SectionTitle } from "@/components/common/section-title";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { TrailerVideo } from "@/components/common/trailer-video";
import { HeroLoop } from "@/components/home/hero-loop";
import { LiveBand } from "@/components/home/live-band";
import { MapArt } from "@/components/home/map-art";
import { NewsList } from "@/components/home/news-list";
import { PlayerHistory } from "@/components/home/player-history";
import { Link } from "@/i18n/navigation";
import { GAME_DATA_VERSION, ROBRUNWIKI_HOME } from "@/lib/game-version";
import { HERO_LOOP } from "@/lib/media";
import { ROBRUNSTATUS_URL } from "@/lib/robrunstatus";
import { STEAM_STORE_URL } from "@/lib/steam";
import { cn } from "@/lib/utils";

// Herramientas: 4 columnas × 3 filas en escritorio, ordenadas por uso.
const tools = [
  { key: "map", href: "/map", image: null, span: "lg:col-span-2 lg:row-span-2", big: true },
  { key: "items", href: "/items", image: "/backgrounds/items.webp", span: "lg:col-span-2" },
  { key: "heists", href: "/heists", image: "/backgrounds/heists.webp", span: "" },
  { key: "weapons", href: "/weapons", image: "/backgrounds/weapons.webp", span: "" },
  { key: "compare", href: "/compare", image: "/backgrounds/home.webp", span: "" },
  { key: "players", href: "/players", image: "/backgrounds/players.webp", span: "" },
  { key: "servers", href: "/servers", image: "/backgrounds/servers.webp", span: "lg:col-span-2" },
] as const;

const benefits = [
  { key: "live", icon: RadioIcon },
  { key: "verified", icon: ShieldCheckIcon },
  { key: "handy", icon: SmartphoneIcon },
] as const;

const sources = [
  { key: "steam", href: STEAM_STORE_URL },
  { key: "status", href: ROBRUNSTATUS_URL },
  { key: "wiki", href: ROBRUNWIKI_HOME },
] as const;

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <div>
      {/* Portada: vídeo de fondo con cámara fija y el texto a la izquierda, con aire */}
      <section className="relative isolate flex min-h-[min(88svh,52rem)] items-end overflow-hidden">
        <Image
          src={HERO_LOOP?.poster ?? "/backgrounds/home.webp"}
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="-z-10 object-cover"
        />
        {HERO_LOOP ? <HeroLoop src={HERO_LOOP.src} className="-z-10" /> : <TrailerVideo clip="home" sound className="-z-10" />}
        <div aria-hidden className="absolute inset-0 -z-10 bg-background/50 lg:hidden" />
        <div aria-hidden className="absolute inset-0 -z-10 scanlines opacity-20" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-background/90 via-background/45 to-transparent" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-gradient-to-t from-background to-transparent" />
        {/* Luz ámbar que respira, como una farola */}
        <div
          aria-hidden
          className="absolute -top-1/4 -left-1/4 -z-10 size-[70vmax] animate-breathe rounded-full bg-[radial-gradient(circle,oklch(0.8_0.15_78/0.14),transparent_60%)]"
        />

        <div className="mx-auto w-full max-w-7xl px-4 pt-28 pb-16 md:pb-24">
          <p className="flex items-center gap-3">
            <span aria-hidden className="hazard h-3 w-10" />
            <span className="hud-label text-primary">{t("Home.eyebrow")}</span>
          </p>
          <h1 className="mt-6 max-w-4xl text-[3.4rem] leading-[0.88] font-black uppercase drop-shadow-[0_4px_24px_rgb(0_0_0/0.8)] sm:text-7xl lg:text-[6.25rem]">
            {t.rich("Home.title", { hl: (c) => <span className="text-primary glow">{c}</span> })}
          </h1>
          <p className="mt-6 max-w-lg text-lg text-foreground/85 [text-shadow:0_1px_10px_rgb(0_0_0/0.9)]">{t("Home.subtitle")}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/map"
              className="hud-cut group inline-flex items-center gap-2 bg-primary px-6 py-3.5 font-heading text-base font-bold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-hazard"
            >
              {t("Home.ctaPrimary")}
              <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link
              href="/items"
              className="hud-cut inline-flex items-center gap-2 bg-foreground/10 px-6 py-3.5 font-heading text-base font-bold tracking-[0.12em] uppercase backdrop-blur transition-colors hover:bg-foreground/20"
            >
              {t("Home.ctaSecondary")}
            </Link>
          </div>
        </div>
      </section>

      <Suspense fallback={<SkeletonBlock className="h-36 w-full" />}>
        <LiveBand />
      </Suspense>

      <div className="mx-auto flex max-w-7xl flex-col gap-24 px-4 py-20 md:gap-32 md:py-28">
        {/* Problema y solución */}
        <section aria-labelledby="home-why" className="reveal grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <SectionTitle index="01" id="home-why" title={t("Home.why.title")} />
            <p className="max-w-md text-xl leading-relaxed text-foreground/80">{t("Home.why.problem")}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {benefits.map(({ key, icon: Icon }) => (
              <li key={key} className="hud-panel flex gap-4 p-5 md:p-6">
                <span className="grid size-11 shrink-0 place-items-center border border-primary/40 text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-heading text-xl font-bold tracking-wide uppercase">{t(`Home.why.${key}.title`)}</span>
                  <span className="mt-1 block text-muted-foreground">{t(`Home.why.${key}.text`)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Herramientas */}
        <section aria-labelledby="home-tools" className="reveal">
          <SectionTitle index="02" id="home-tools" title={t("Home.sectionsTitle")} />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[repeat(3,13.5rem)]">
            {tools.map((s, i) => {
              const big = "big" in s && s.big;
              return (
                <li key={s.key} className={cn("min-h-52", s.span)}>
                  <Link
                    href={s.href}
                    className="hud-panel group relative flex h-full flex-col justify-between overflow-hidden p-5 [--panel-bg:oklch(0.1_0_0)] md:p-6"
                  >
                    {s.image ? (
                      <Image
                        src={s.image}
                        alt=""
                        fill
                        unoptimized
                        sizes={big ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 100vw"}
                        className="object-cover opacity-45 grayscale-[60%] transition-all duration-700 group-hover:scale-105 group-hover:opacity-70 group-hover:grayscale-0"
                      />
                    ) : (
                      <MapArt className="absolute inset-0 size-full opacity-80 transition-transform duration-[1.5s] ease-out group-hover:scale-105" />
                    )}
                    {s.image && <span aria-hidden className="absolute inset-0 scanlines opacity-40" />}
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/5" />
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

        {/* Actividad */}
        <section aria-labelledby="home-activity" className="reveal">
          <SectionTitle index="03" id="home-activity" title={t("Home.activityTitle")} />
          <Suspense fallback={<SkeletonBlock className="h-80" />}>
            <PlayerHistory />
          </Suspense>
        </section>

        <div className="reveal">
          <Suspense fallback={<SkeletonBlock className="h-56" />}>
            <NewsList />
          </Suspense>
        </div>

        {/* De dónde salen los datos */}
        <section aria-labelledby="home-sources" className="reveal">
          <SectionTitle index="05" id="home-sources" title={t("Home.sources.title")} />
          <div className="grid gap-3 md:grid-cols-3">
            {sources.map((s) => (
              <SourceCard key={s.key} href={s.href} name={t(`Home.sources.${s.key}.name`)}>
                {t(`Home.sources.${s.key}.what`)}
              </SourceCard>
            ))}
          </div>
          <div className="mt-10 flex flex-col items-start gap-5 border-t pt-10 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-display text-3xl leading-none font-black uppercase md:text-4xl">{t("Home.sources.free")}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t("Home.sources.version", { version: GAME_DATA_VERSION })}</p>
            </div>
            <Link
              href="/map"
              className="hud-cut group inline-flex items-center gap-2 bg-primary px-6 py-3.5 font-heading text-base font-bold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-hazard"
            >
              {t("Home.ctaPrimary")}
              <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function SourceCard({ href, name, children }: { href: string; name: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="hud-panel group flex gap-4 p-5 transition-colors hover:border-primary/50">
      <DatabaseIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <span>
        <span className="flex items-center gap-1.5 font-heading text-lg font-bold tracking-wide uppercase group-hover:text-primary">
          {name}
          <ArrowUpRightIcon className="size-4" aria-hidden />
        </span>
        <span className="mt-1 block text-sm text-muted-foreground">{children}</span>
      </span>
    </a>
  );
}

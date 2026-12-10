import type { ReactNode } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { mainNav, type NavItem } from "@/config/nav";
import { SECTION_CLIP, type SectionClip } from "@/lib/media";
import { cn } from "@/lib/utils";
import { TrailerVideo } from "./trailer-video";

/**
 * Cabecera de página tipo pantalla de HUD. Con `image` lleva una captura del juego de fondo
 * y, en las secciones del menú, encima el tráiler oficial empezando en una escena de su tema;
 * con `navKey` muestra el número de sección del menú.
 */
export async function PageHeader({
  title,
  subtitle,
  actions,
  image,
  navKey,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  image?: string;
  navKey?: NavItem["key"];
}) {
  const t = await getTranslations("Common");
  const index = navKey ? mainNav.findIndex((n) => n.key === navKey) : -1;
  const clip = navKey && navKey in SECTION_CLIP ? (navKey as SectionClip) : null;

  return (
    <header
      className={cn(
        "hud-panel relative -mx-4 overflow-hidden px-5 pb-7 [--cut:24px] [--panel-bg:oklch(0.09_0_0)] sm:mx-0 sm:px-8 sm:pb-9",
        image ? "pt-28 sm:pt-36" : "pt-10",
      )}
    >
      {image && (
        <>
          <Image src={image} alt="" fill priority unoptimized sizes="100vw" className="object-cover opacity-90" />
          {clip && <TrailerVideo clip={clip} controlsClassName="top-4 right-4 sm:right-6" />}
          <div aria-hidden className="absolute inset-0 scanlines opacity-50" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/10 to-transparent" />
        </>
      )}
      {index >= 0 && (
        <p className="absolute top-5 left-5 flex items-center gap-2 sm:left-8">
          <span className="font-mono text-xs text-primary">
            {"//"} {String(index + 1).padStart(2, "0")}
          </span>
          <span className="hud-label text-foreground/70">{t("sector")}</span>
        </p>
      )}
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-6xl leading-[0.85] font-black uppercase drop-shadow-[0_4px_20px_rgb(0_0_0/0.9)] md:text-8xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-4 max-w-2xl text-base text-foreground/80 [text-shadow:0_1px_8px_rgb(0_0_0/0.9)] md:text-lg">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="relative shrink-0">{actions}</div>}
      </div>
      <span aria-hidden className="hazard absolute right-0 bottom-0 h-1.5 w-40" />
    </header>
  );
}

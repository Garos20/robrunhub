import type { ReactNode } from "react";
import Image from "next/image";
import type { NavItem } from "@/config/nav";
import { SECTION_CLIP, type SectionClip } from "@/lib/media";
import { cn } from "@/lib/utils";
import { TrailerVideo } from "./trailer-video";

/**
 * Cabecera editorial a todo el ancho: foto del juego casi en blanco y negro (con el tráiler encima
 * en las secciones del menú), rótulo pequeño, titular enorme y una frase en cursiva.
 * `aside` va a la derecha en escritorio (lote destacado, récords…); `children`, bajo el texto.
 */
export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  image,
  navKey,
  aside,
  children,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  image?: string;
  navKey?: NavItem["key"];
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const clip = navKey && navKey in SECTION_CLIP ? (navKey as SectionClip) : null;

  return (
    <header className={cn("relative isolate overflow-hidden border-b", className)}>
      {image && (
        <>
          <Image
            src={image}
            alt=""
            fill
            priority
            unoptimized
            sizes="100vw"
            className="-z-10 object-cover opacity-35 grayscale-[85%]"
          />
          {clip && (
            <TrailerVideo
              clip={clip}
              className="-z-10 opacity-40! grayscale-[85%]"
              controlsClassName="right-4 bottom-4 sm:right-6"
            />
          )}
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/80 to-background/30" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-background to-transparent" />
        </>
      )}
      <div
        className={cn(
          "mx-auto grid max-w-7xl gap-10 px-4 pt-16 pb-12 md:pt-24 md:pb-16",
          aside && "lg:grid-cols-[1.05fr_1fr] lg:items-end lg:gap-16",
        )}
      >
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="mt-5 text-[clamp(3.6rem,10vw,9.5rem)] leading-[0.82] font-extrabold uppercase">{title}</h1>
          {subtitle && (
            <p className="voice mt-6 max-w-xl text-2xl leading-snug text-foreground/75 md:text-[1.9rem]">{subtitle}</p>
          )}
          {children}
          {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
        </div>
        {aside && <div className="min-w-0">{aside}</div>}
      </div>
    </header>
  );
}

/** Parte de un titular en cursiva y color de acento (para usar con t.rich). */
export function Voice({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("voice text-primary", className)}>{children}</span>;
}

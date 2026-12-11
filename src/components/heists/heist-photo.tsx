import Image from "next/image";
import type { HeistPhoto, PhotoFile } from "@/lib/heist-photos";
import { cn } from "@/lib/utils";

/** Foto de cerca de algo que se abre. */
export function CloseupPhoto({ file, alt, className }: { file: PhotoFile; alt: string; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <Image src={file.src} alt={alt} fill unoptimized sizes="(min-width: 640px) 40vw, 100vw" className="object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
    </div>
  );
}

/** Foto del robo con marcadores numerados que remiten a la guía de botín. */
export function HeistPhotoFigure({
  photo,
  alt,
  numberOf,
  labelOf,
  caption,
}: {
  photo: HeistPhoto;
  alt: string;
  /** Número de la fila de la guía para un tipo de punto (null si no está en este robo). */
  numberOf: (point: string) => number | null;
  labelOf: (point: string) => string;
  caption: string;
}) {
  const main = photo.main;
  return (
    <figure className="flex flex-col gap-3 self-start">
      <div className="relative overflow-hidden border shadow-[0_30px_80px_-40px_rgb(0_0_0/0.9)]">
        <Image src={main.src} alt={alt} width={main.width} height={main.height} priority unoptimized className="block h-auto w-full" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
        <ul>
          {main.markers.map((m) => {
            const n = numberOf(m.point);
            if (n === null) return null;
            return (
              <li
                key={`${m.point}-${m.x}`}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${m.x.toFixed(2)}%`, top: `${m.y.toFixed(2)}%` }}
              >
                <span className="relative flex size-8 items-center justify-center md:size-9">
                  <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-primary/40 [animation-duration:2.4s]" />
                  <span className="relative grid size-full place-items-center rounded-full border-2 border-background bg-primary font-mono text-sm font-bold text-primary-foreground shadow-lg">
                    {n}
                  </span>
                </span>
                <span className="sr-only">{labelOf(m.point)}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <figcaption className="font-mono text-[11px] text-muted-foreground/80">{caption}</figcaption>
    </figure>
  );
}

/** Cartel del robo cuando aún no hay foto: el botín más valioso en grande sobre un escenario oscuro. */
export function HeistPoster({
  loot,
  watermark,
  eyebrow,
  caption,
}: {
  loot: { key: string; img: string | null; name: string; value: string | null }[];
  watermark: React.ReactNode;
  eyebrow: string;
  caption: string;
}) {
  const [hero, ...rest] = loot;
  return (
    <figure className="flex flex-col gap-3 self-start">
      <div className="relative isolate aspect-[4/3] overflow-hidden border bg-[#0c0b09] sm:aspect-video shadow-[0_30px_80px_-40px_rgb(0_0_0/0.9)]">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_70%_at_50%_58%,oklch(0.8_0.15_78/0.22),transparent_70%)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-[linear-gradient(to_top,oklch(0.8_0.15_78/0.08),transparent)]" />
        <div aria-hidden className="absolute -right-10 -bottom-14 -z-10 text-white/[0.035] [&_svg]:size-80">{watermark}</div>
        <div aria-hidden className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(0deg,transparent_0_3px,rgb(255_255_255/0.012)_3px_4px)]" />
        <p className="absolute top-4 left-5 eyebrow text-primary">{eyebrow}</p>
        <ul className="flex h-full items-end justify-center gap-[4%] px-[6%] pt-12 pb-[9%]">
          {rest[0] && <PosterItem item={rest[0]} size="side" />}
          {hero && <PosterItem item={hero} size="hero" />}
          {rest[1] && <PosterItem item={rest[1]} size="side" />}
        </ul>
      </div>
      <figcaption className="font-mono text-[11px] text-muted-foreground/80">{caption}</figcaption>
    </figure>
  );
}

function PosterItem({ item, size }: { item: { img: string | null; name: string; value: string | null }; size: "hero" | "side" }) {
  return (
    <li className={cn("flex min-w-0 flex-col items-center gap-2 text-center", size === "hero" ? "w-[38%]" : "w-[24%] pb-[3%]")}>
      <div className="relative aspect-square w-full">
        <div aria-hidden className="absolute inset-[18%] rounded-full bg-primary/25 blur-2xl" />
        {item.img && (
          <Image src={item.img} alt="" fill unoptimized sizes="20vw" className="relative object-contain drop-shadow-[0_18px_30px_rgb(0_0_0/0.7)]" />
        )}
        <div aria-hidden className="absolute inset-x-[12%] -bottom-1 h-3 rounded-[50%] bg-black/70 blur-md" />
      </div>
      <p className={cn("line-clamp-2 leading-tight", size === "hero" ? "text-sm font-semibold md:text-base" : "text-xs text-foreground/80")}>{item.name}</p>
      {item.value && <p className={cn("font-mono text-primary", size === "hero" ? "text-sm" : "text-[11px]")}>{item.value}</p>}
    </li>
  );
}

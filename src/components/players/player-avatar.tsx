import { cn } from "@/lib/utils";

export function PlayerAvatar({ src, name, className }: { src: string | null; name: string; className?: string }) {
  if (!src) {
    return (
      <span
        aria-hidden
        className={cn("grid size-10 shrink-0 place-items-center rounded-md bg-muted font-heading uppercase", className)}
      >
        {name.charAt(0)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- avatares del CDN de Steam
    <img src={src} alt="" loading="lazy" className={cn("size-10 shrink-0 rounded-md bg-muted", className)} />
  );
}

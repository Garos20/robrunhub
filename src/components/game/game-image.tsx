import Image from "next/image";
import { cn } from "@/lib/utils";

/** Icono del juego (128 × 128). Si no hay imagen, muestra lo que se pase en `fallback`. */
export function GameImage({
  src,
  alt,
  className,
  fallback,
  priority,
}: {
  src: string | null;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
  priority?: boolean;
}) {
  if (!src) return <>{fallback ?? null}</>;
  return (
    <Image
      src={src}
      alt={alt}
      width={128}
      height={128}
      unoptimized
      priority={priority}
      className={cn("object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]", className)}
    />
  );
}

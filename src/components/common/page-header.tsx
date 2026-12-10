import type { ReactNode } from "react";
import Image from "next/image";

/**
 * Cabecera de página. Con `image` se convierte en un banner con una captura del juego de fondo.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  image,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  image?: string;
}) {
  const content = (
    <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-bold uppercase drop-shadow-lg md:text-6xl">{title}</h1>
        {subtitle && <p className="mt-2 text-muted-foreground [text-shadow:0_1px_8px_rgb(0_0_0/0.8)]">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
  if (!image) return content;
  return (
    <div className="relative -mx-4 overflow-hidden border-y px-4 pt-24 pb-6 sm:mx-0 sm:rounded-3xl sm:border sm:px-8 sm:pt-32 sm:pb-8">
      <Image src={image} alt="" fill priority unoptimized sizes="100vw" className="object-cover" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-background/10" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
      {content}
    </div>
  );
}

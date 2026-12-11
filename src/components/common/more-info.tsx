import type { ReactNode } from "react";
import { InfoIcon } from "lucide-react";
import { useTranslations } from "next-intl";

/** Bloque plegado con explicaciones: no se muestra hasta que se pide. */
export function MoreInfo({ children }: { children: ReactNode }) {
  const t = useTranslations("Common");
  return (
    <details className="group border-y py-4 text-sm text-muted-foreground">
      <summary className="eyebrow flex cursor-pointer list-none items-center gap-2 text-foreground [&::-webkit-details-marker]:hidden">
        <InfoIcon className="size-4 text-primary" aria-hidden />
        {t("moreInfo")}
        <span aria-hidden className="ml-auto transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="mt-4 flex max-w-3xl flex-col gap-2 leading-relaxed">{children}</div>
    </details>
  );
}

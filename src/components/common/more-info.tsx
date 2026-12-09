import type { ReactNode } from "react";
import { InfoIcon } from "lucide-react";
import { useTranslations } from "next-intl";

/** Bloque plegado con explicaciones: no se muestra hasta que se pide. */
export function MoreInfo({ children }: { children: ReactNode }) {
  const t = useTranslations("Common");
  return (
    <details className="group rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-foreground [&::-webkit-details-marker]:hidden">
        <InfoIcon className="size-4 text-primary" aria-hidden />
        {t("moreInfo")}
        <span aria-hidden className="ml-auto transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="mt-3 flex flex-col gap-1.5">{children}</div>
    </details>
  );
}

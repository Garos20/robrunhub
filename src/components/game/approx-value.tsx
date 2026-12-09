import { useTranslations } from "next-intl";

/** Valor de una sola fuente: se marca como aproximado. */
export function ApproxBadge() {
  const t = useTranslations("Common");
  return (
    <span
      title={t("approxHint")}
      className="ml-1.5 inline-flex items-center rounded border border-dashed border-muted-foreground/40 px-1 py-px align-middle text-[0.65rem] font-normal text-muted-foreground italic"
    >
      {t("approx")}
    </span>
  );
}

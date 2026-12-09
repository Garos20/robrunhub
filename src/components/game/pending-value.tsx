import { useTranslations } from "next-intl";

/** Marca un dato del juego que aún no se conoce. */
export function PendingValue() {
  const t = useTranslations("Common");
  return (
    <span
      title={t("pendingHint")}
      className="inline-flex items-center rounded border border-dashed border-muted-foreground/40 px-1.5 py-px text-xs text-muted-foreground italic"
    >
      {t("pending")}
    </span>
  );
}

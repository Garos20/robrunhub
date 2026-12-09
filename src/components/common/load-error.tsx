import { TriangleAlertIcon } from "lucide-react";
import { useTranslations } from "next-intl";

export function LoadError() {
  const t = useTranslations("Common");
  return (
    <p className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm">
      <TriangleAlertIcon className="size-4 shrink-0 text-destructive" aria-hidden />
      {t("loadError")}
    </p>
  );
}

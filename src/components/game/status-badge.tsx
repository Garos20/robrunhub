import { BadgeCheckIcon, CircleDashedIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { DataStatus } from "@/lib/types/game";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: DataStatus; className?: string }) {
  const t = useTranslations("Common");
  const verified = status === "verificado";
  const Icon = verified ? BadgeCheckIcon : CircleDashedIcon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs",
        verified ? "text-accent-foreground" : "text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {verified ? t("verified") : t("unverified")}
    </span>
  );
}

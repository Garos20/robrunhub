import { useFormatter, useTranslations } from "next-intl";
import type { MarkStat } from "@/lib/types/game";
import { PendingValue } from "./pending-value";

/** Muestra una estadística con su unidad. Escopetas: «9 × 8» (daño × perdigones). */
export function StatValue({ stat, value, pellets = 1 }: { stat: MarkStat; value: number | null; pellets?: number }) {
  const t = useTranslations("Weapons");
  const format = useFormatter();
  if (value === null) return <PendingValue />;
  if (stat === "research_cost" && value === 0) return <span>{t("free")}</span>;
  if ((stat === "damage" || stat === "headshot_damage") && pellets > 1) {
    return <span className="tabular-nums">{t("pellets", { damage: format.number(value), pellets })}</span>;
  }
  return <span className="tabular-nums">{t(`units.${stat}`, { value: format.number(value) })}</span>;
}

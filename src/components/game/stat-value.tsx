import { useFormatter, useTranslations } from "next-intl";
import type { WeaponStat } from "@/lib/types/game";
import { PendingValue } from "./pending-value";

export function StatValue({ stat, value }: { stat: WeaponStat; value: number | null }) {
  const t = useTranslations("Weapons.units");
  const format = useFormatter();
  if (value === null) return <PendingValue />;
  return <span className="tabular-nums">{t(stat, { value: format.number(value) })}</span>;
}

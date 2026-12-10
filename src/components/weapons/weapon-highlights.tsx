import { CrosshairIcon, LayersIcon, SparklesIcon, ZapIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { comparableStat, type MarkStat, type Weapon } from "@/lib/types/game";
import { StatValue } from "@/components/game/stat-value";
import { WeaponIcon } from "./weapon-icon";
import { GameImage } from "@/components/game/game-image";

/** La mejor versión de cualquier arma en una estadística. */
function top(weapons: Weapon[], stat: MarkStat) {
  let best: { weapon: Weapon; value: number; raw: number; mark: number } | null = null;
  for (const w of weapons) {
    for (const m of w.weapon_marks) {
      const value = comparableStat(w, m, stat);
      if (value !== null && (!best || value > best.value)) {
        best = { weapon: w, value, raw: (stat === "dps" ? value : m[stat as Exclude<MarkStat, "dps">]) ?? value, mark: m.mark };
      }
    }
  }
  return best;
}

/** Fila de destacados: para empezar y récords del juego. Todo se calcula con los datos. */
export async function WeaponHighlights({ weapons }: { weapons: Weapon[] }) {
  const t = await getTranslations("Weapons");
  const starters = weapons.filter((w) => w.beginner_pick);
  const records = (
    [
      { stat: "dps", Icon: ZapIcon },
      { stat: "range_m", Icon: CrosshairIcon },
      { stat: "magazine", Icon: LayersIcon },
    ] as const
  ).map((r) => ({ ...r, best: top(weapons, r.stat) }));

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {starters.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-primary/40 bg-gradient-to-br from-accent to-card p-4">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-foreground">
            <SparklesIcon className="size-3.5" aria-hidden />
            {t("highlights.beginner")}
          </p>
          <div className="flex flex-wrap gap-2">
            {starters.map((w) => (
              <Link
                key={w.id}
                href={`/weapons/${w.slug}`}
                className="font-heading text-xl tracking-wide uppercase hover:text-primary"
              >
                {w.name_en}
              </Link>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("highlights.beginnerHint")}</p>
        </div>
      )}
      {records.map(({ stat, Icon, best }) =>
        best ? (
          <Link
            key={stat}
            href={`/weapons/${best.weapon.slug}`}
            className="group relative flex flex-col gap-1 overflow-hidden rounded-2xl border bg-card p-4 transition-colors hover:border-primary/50"
          >
            <GameImage
              src={best.weapon.weapon_marks.find((m) => m.mark === best.mark)?.image_url ?? best.weapon.image_url}
              alt=""
              className="absolute -right-2 -bottom-3 size-28 opacity-60 transition-all group-hover:scale-105 group-hover:opacity-90"
              fallback={
                <WeaponIcon
                  category={best.weapon.category}
                  className="absolute -right-3 -bottom-1 h-14 w-36 text-muted/80 transition-colors group-hover:text-accent"
                />
              }
            />
            <p className="relative inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Icon className="size-3.5 text-primary" aria-hidden />
              {t(`highlights.${stat}`)}
            </p>
            <p className="relative font-heading text-xl tracking-wide uppercase">
              {best.weapon.name_en}
              {best.weapon.weapon_marks.length > 1 && <span className="ml-1 text-sm text-muted-foreground">Mk{best.mark}</span>}
            </p>
            <p className="relative text-2xl font-bold text-primary">
              <StatValue stat={stat} value={best.raw} />
            </p>
          </Link>
        ) : null,
      )}
    </div>
  );
}

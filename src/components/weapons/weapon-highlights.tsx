import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { comparableStat, type MarkStat, type Weapon } from "@/lib/types/game";
import { StatValue } from "@/components/game/stat-value";
import { cn } from "@/lib/utils";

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

/** Récords del juego y armas para empezar, como índice editorial. Todo se calcula con los datos. */
export async function WeaponHighlights({ weapons }: { weapons: Weapon[] }) {
  const t = await getTranslations("Weapons");
  const starters = weapons.filter((w) => w.beginner_pick);
  const records = (["dps", "range_m", "magazine"] as const).map((stat) => ({ stat, best: top(weapons, stat) }));

  return (
    <div>
      <p className="eyebrow">{t("hero.records")}</p>
      <ul className="mt-4 divide-y border-y">
        {records.map(({ stat, best }, i) =>
          best ? (
            <li key={stat}>
              <Link href={`/weapons/${best.weapon.slug}`} className="group flex items-end justify-between gap-6 py-4">
                <span className="min-w-0">
                  <span className="eyebrow block">{t(`highlights.${stat}`)}</span>
                  <span className="mt-1 block truncate font-display text-3xl leading-none font-bold uppercase transition-colors group-hover:text-primary">
                    {best.weapon.name_en}
                    {best.weapon.weapon_marks.length > 1 && (
                      <span className="ml-2 font-mono text-xs font-normal text-muted-foreground normal-case">Mk{best.mark}</span>
                    )}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 font-display text-5xl leading-none font-extrabold tabular-nums md:text-6xl",
                    i === 0 && "text-primary",
                  )}
                >
                  <StatValue stat={stat} value={best.raw} />
                </span>
              </Link>
            </li>
          ) : null,
        )}
      </ul>
      {starters.length > 0 && (
        <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="eyebrow">{t("hero.starters")}</span>
          {starters.map((w) => (
            <Link key={w.id} href={`/weapons/${w.slug}`} className="voice text-xl text-foreground/85 hover:text-primary">
              {w.name_en}
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}

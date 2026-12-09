import { useFormatter, useLocale, useTranslations } from "next-intl";
import { PendingValue } from "@/components/game/pending-value";
import { StatusBadge } from "@/components/game/status-badge";
import { localized, type Heist, type RiskLevel } from "@/lib/types/game";
import { cn } from "@/lib/utils";

const RISK_STYLE: Record<RiskLevel, string> = {
  low: "border-border text-muted-foreground",
  medium: "border-primary/40 text-primary",
  high: "border-chart-5/50 text-chart-5",
  extreme: "border-destructive bg-destructive/15 text-destructive",
};
const RISK_BARS: Record<RiskLevel, number> = { low: 1, medium: 2, high: 3, extreme: 4 };

function Risk({ risk }: { risk: RiskLevel | null }) {
  const t = useTranslations("Heists.risks");
  if (!risk) return <PendingValue />;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
        RISK_STYLE[risk],
      )}
    >
      <span className="flex items-end gap-px" aria-hidden>
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className={cn("w-0.5 rounded-sm bg-current", n > RISK_BARS[risk] && "opacity-25")}
            style={{ height: 3 + n * 2 }}
          />
        ))}
      </span>
      {t(risk)}
    </span>
  );
}

function Loot({ heist }: { heist: Heist }) {
  const format = useFormatter();
  const { loot_min: min, loot_max: max } = heist;
  if (min === null && max === null) return <PendingValue />;
  if (min !== null && max !== null && min !== max) {
    return (
      <span className="tabular-nums">
        {format.number(min)}–{format.number(max)}
      </span>
    );
  }
  return <span className="tabular-nums">{format.number((min ?? max)!)}</span>;
}

function Players({ heist }: { heist: Heist }) {
  const t = useTranslations("Heists");
  const { players_min: min, players_max: max, players_recommended: rec } = heist;
  return (
    <span className="flex flex-col gap-0.5">
      <span>
        {t("recommended")}: {rec !== null ? <strong className="tabular-nums">{rec}</strong> : <PendingValue />}
      </span>
      {(min !== null || max !== null) && (
        <span className="text-xs text-muted-foreground tabular-nums">
          {t("playersRange", { min: min ?? "?", max: max ?? "?" })}
        </span>
      )}
    </span>
  );
}

function Duration({ minutes }: { minutes: number | null }) {
  const t = useTranslations("Heists");
  if (minutes === null) return <PendingValue />;
  return <span className="tabular-nums">{t("durationValue", { minutes })}</span>;
}

export function HeistsTable({ heists }: { heists: Heist[] }) {
  const t = useTranslations("Heists");
  const locale = useLocale();

  return (
    <>
      {/* Escritorio: tabla */}
      <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-medium">{t("name")}</th>
              <th scope="col" className="px-4 py-3 font-medium">{t("loot")}</th>
              <th scope="col" className="px-4 py-3 font-medium">{t("risk")}</th>
              <th scope="col" className="px-4 py-3 font-medium">{t("players")}</th>
              <th scope="col" className="px-4 py-3 font-medium">{t("duration")}</th>
            </tr>
          </thead>
          <tbody>
            {heists.map((h) => {
              const { name, description } = localized(h, locale);
              return (
                <tr key={h.id} className="border-b align-top last:border-0">
                  <th scope="row" className="px-4 py-3 text-left font-normal">
                    <span className="font-heading text-base tracking-wide uppercase">{name}</span>
                    {description && (
                      <span className="mt-1 block max-w-sm text-xs text-muted-foreground">{description}</span>
                    )}
                    <StatusBadge status={h.status} className="mt-1.5" />
                  </th>
                  <td className="px-4 py-3"><Loot heist={h} /></td>
                  <td className="px-4 py-3"><Risk risk={h.risk} /></td>
                  <td className="px-4 py-3"><Players heist={h} /></td>
                  <td className="px-4 py-3"><Duration minutes={h.duration_minutes} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Móvil: tarjetas */}
      <ul className="flex flex-col gap-4 md:hidden">
        {heists.map((h) => {
          const { name, description } = localized(h, locale);
          return (
            <li key={h.id} className="rounded-xl border bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="font-heading text-lg tracking-wide uppercase">{name}</p>
                <Risk risk={h.risk} />
              </div>
              {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">{t("loot")}</dt>
                  <dd className="mt-0.5"><Loot heist={h} /></dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("duration")}</dt>
                  <dd className="mt-0.5"><Duration minutes={h.duration_minutes} /></dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-muted-foreground">{t("players")}</dt>
                  <dd className="mt-0.5"><Players heist={h} /></dd>
                </div>
              </dl>
              <StatusBadge status={h.status} className="mt-3" />
            </li>
          );
        })}
      </ul>
    </>
  );
}

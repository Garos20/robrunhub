"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// Reloj compartido que avanza cada segundo. En el servidor no hay hora (null).
function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 1000);
  return () => clearInterval(id);
}
const nowSeconds = () => Math.floor(Date.now() / 1000);
const noTime = () => null;

/** Cuenta atrás en fichas, como un panel de salidas de aeropuerto. */
export function FlapCountdown({ target, dim = false }: { target: string; dim?: boolean }) {
  const t = useTranslations("Servers");
  const now = useSyncExternalStore(subscribe, nowSeconds, noTime);
  const left = now === null ? null : Math.max(0, Math.floor(new Date(target).getTime() / 1000) - now);

  if (left === 0) return <span className="voice text-3xl text-ok">{t("wipeNow")}</span>;

  const pad = (n: number) => String(n).padStart(2, "0");
  const groups =
    left === null
      ? ["--", "--", "--"]
      : left >= 86400
        ? [`${Math.floor(left / 86400)}d`, pad(Math.floor((left % 86400) / 3600)), pad(Math.floor((left % 3600) / 60))]
        : [pad(Math.floor(left / 3600)), pad(Math.floor((left % 3600) / 60)), pad(left % 60)];

  return (
    <span className="inline-flex items-center gap-1.5 md:gap-2" role="timer" aria-live="off">
      {groups.map((g, i) => (
        <span key={i} className="inline-flex items-center gap-1.5 md:gap-2">
          {i > 0 && <span className="font-mono text-2xl text-muted-foreground md:text-3xl" aria-hidden>:</span>}
          <span className="inline-flex gap-0.5">
            {g.split("").map((c, j) => (
              <span
                key={j}
                className={cn(
                  "relative inline-flex h-12 w-8 items-center justify-center overflow-hidden bg-[oklch(0.2_0_0)] font-mono text-3xl tabular-nums shadow-[inset_0_1px_0_oklch(1_0_0/0.08)] md:h-16 md:w-11 md:text-[2.6rem]",
                  dim ? "text-foreground/60" : "text-primary",
                )}
              >
                {c}
                {/* Pliegue central de la ficha */}
                <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-black/70" />
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

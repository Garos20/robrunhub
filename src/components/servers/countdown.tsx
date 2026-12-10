"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

// Reloj compartido que avanza cada segundo. En el servidor no hay hora (null).
function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 1000);
  return () => clearInterval(id);
}
const nowSeconds = () => Math.floor(Date.now() / 1000);
const noTime = () => null;

/** Cuenta atrás hasta `target`, calculada solo en el navegador. Con `bare` muestra solo el reloj. */
export function Countdown({ target, bare = false }: { target: string; bare?: boolean }) {
  const t = useTranslations("Servers");
  const now = useSyncExternalStore(subscribe, nowSeconds, noTime);

  if (now === null) return <span className="inline-block h-5 w-24 animate-pulse rounded bg-muted/50" />;
  const left = new Date(target).getTime() - now * 1000;
  if (left <= 0) return <span>{t("wipeNow")}</span>;
  return <span className="tabular-nums">{bare ? parts(left) : t("countdown", { time: parts(left) })}</span>;
}

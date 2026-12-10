"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { LoaderIcon, SearchIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Countdown } from "./countdown";

type Estimate =
  | { known: false; reason: "not_reported" | "bad_id" | "unknown" }
  | { known: true; id: string; openedAt: string; nextWipeAt: string; exact: boolean };

type State = { status: "idle" | "loading" | "error" } | { status: "done"; data: Estimate };

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};

/** Busca un servidor por su ID (p. ej. «EU 6107») y muestra cuándo abrió y cuándo se reinicia. */
export function ServerLookup() {
  const t = useTranslations("Servers.lookup");
  const format = useFormatter();
  const router = useRouter();
  const [value, setValue] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const now = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 30_000) * 30_000, () => null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setState({ status: "loading" });
    try {
      const res = await fetch(`/api/server-estimate?id=${encodeURIComponent(value)}`);
      if (res.status === 400) return setState({ status: "done", data: { known: false, reason: "bad_id" } });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as Estimate;
      setState({ status: "done", data });
      // El servidor se guarda en la lista comunitaria: se vuelve a pedir la página para verlo.
      if (data.known) setTimeout(() => router.refresh(), 1500);
    } catch {
      setState({ status: "error" });
    }
  }

  const when = (iso: string) =>
    format.dateTime(new Date(iso), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={onSubmit} className="flex gap-2">
        <label htmlFor="server-id" className="sr-only">
          {t("label")}
        </label>
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="server-id"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t("placeholder")}
            autoComplete="off"
            spellCheck={false}
            className="h-12 w-full border bg-black/50 pr-3 pl-10 font-mono text-base tracking-wider uppercase placeholder:text-muted-foreground/60 placeholder:normal-case focus-visible:border-primary focus-visible:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={state.status === "loading"}
          className="hud-cut inline-flex h-12 items-center gap-2 bg-primary px-5 font-heading font-bold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-hazard disabled:opacity-60 [--cut:8px]"
        >
          {state.status === "loading" && <LoaderIcon className="size-4 animate-spin" aria-hidden />}
          {t("submit")}
        </button>
      </form>

      <div aria-live="polite">
        {state.status === "error" && <p className="text-sm text-danger">{t("error")}</p>}
        {state.status === "done" && !state.data.known && (
          <p className="border-l-2 border-primary/60 pl-3 text-sm text-muted-foreground">{t(`reasons.${state.data.reason}`)}</p>
        )}
        {state.status === "done" && state.data.known && (() => {
          const d = state.data;
          const start = new Date(d.openedAt).getTime();
          const end = new Date(d.nextWipeAt).getTime();
          const pct = now === null ? null : Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
          return (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="font-display text-4xl leading-none font-black uppercase">{d.id}</p>
                {!d.exact && <span className="border border-dashed px-1.5 py-px text-xs text-muted-foreground italic">{t("approx")}</span>}
              </div>
              <dl className="grid gap-4 sm:grid-cols-3">
                <div>
                  <dt className="hud-label">{t("opened")}</dt>
                  <dd className="mt-1 font-mono text-sm">{when(d.openedAt)}</dd>
                </div>
                <div>
                  <dt className="hud-label">{t("wipeAt")}</dt>
                  <dd className="mt-1 font-mono text-sm">{when(d.nextWipeAt)}</dd>
                </div>
                <div>
                  <dt className="hud-label">{t("wipeIn")}</dt>
                  <dd className="mt-1 font-display text-3xl leading-none font-black text-primary glow">
                    <Countdown target={d.nextWipeAt} bare />
                  </dd>
                </div>
              </dl>
              <div>
                <div className="flex justify-between font-mono text-[10px] text-muted-foreground uppercase">
                  <span>{t("lifeStart")}</span>
                  <span>{pct === null ? "" : `${Math.round(pct)}%`}</span>
                  <span>{t("lifeEnd")}</span>
                </div>
                <div className="mt-1 h-3 border bg-black/50 p-0.5">
                  <div className="hazard h-full transition-[width] duration-700" style={{ width: `${pct ?? 0}%` }} />
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

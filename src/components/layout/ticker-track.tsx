"use client";

import { Countdown } from "@/components/servers/countdown";
import { cn } from "@/lib/utils";
import { LiveTag } from "./live-tag";

export type TickerItem = {
  label: string;
  value?: string;
  countdown?: string;
  tone?: "accent" | "ok" | "danger";
};

const TONE = { accent: "text-primary", ok: "text-ok", danger: "text-danger" } as const;

function Items({ items }: { items: TickerItem[] }) {
  return (
    <>
      {items.map((it) => (
        <li key={it.label} className="flex shrink-0 items-center gap-2 px-5">
          <span className="text-muted-foreground">{it.label}</span>
          <span className={cn("font-semibold text-foreground", it.tone && TONE[it.tone])}>
            {it.countdown ? <Countdown target={it.countdown} bare /> : it.value}
          </span>
          <span aria-hidden className="ml-3 size-1 rotate-45 bg-primary/50" />
        </li>
      ))}
    </>
  );
}

/** Cinta que se desplaza en bucle; se para al pasar el ratón. */
export function TickerTrack({ label, items }: { label: string; items: TickerItem[] }) {
  return (
    <div className="group flex h-8 items-center overflow-hidden border-b bg-black/80 font-mono text-[11px] tracking-wide uppercase">
      <LiveTag label={label} />
      <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_4%,black_96%,transparent)]">
        <div className="flex w-max animate-ticker group-hover:[animation-play-state:paused]">
          <ul className="flex">
            <Items items={items} />
          </ul>
          <ul className="flex" aria-hidden>
            <Items items={items} />
          </ul>
        </div>
      </div>
    </div>
  );
}

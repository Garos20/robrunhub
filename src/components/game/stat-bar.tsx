import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Barra horizontal: el valor respecto al máximo del juego. El texto va siempre visible. */
export function StatBar({
  value,
  max,
  color = "var(--primary)",
  label,
  children,
  className,
  title,
}: {
  value: number | null;
  max: number;
  color?: string;
  label?: ReactNode;
  children?: ReactNode;
  className?: string;
  title?: string;
}) {
  const pct = value === null || max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={cn("flex flex-col gap-1", className)} title={title}>
      {(label || children) && (
        <div className="flex items-baseline justify-between gap-2 text-xs">
          {label && <span className="text-muted-foreground">{label}</span>}
          {children && <span className="font-medium text-foreground">{children}</span>}
        </div>
      )}
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

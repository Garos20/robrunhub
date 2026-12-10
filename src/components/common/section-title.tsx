import type { ReactNode } from "react";

/** Título de sección con número de índice y línea que se desvanece. */
export function SectionTitle({ index, title, action, id }: { index: string; title: string; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end gap-x-4 gap-y-2">
      <span aria-hidden className="pb-1 font-mono text-sm text-primary">
        {"//"} {index}
      </span>
      <h2 id={id} className="font-display text-4xl leading-none font-black tracking-normal uppercase md:text-5xl">
        {title}
      </h2>
      <span aria-hidden className="mb-2 hidden h-px min-w-12 flex-1 bg-gradient-to-r from-border to-transparent sm:block" />
      {action}
    </div>
  );
}

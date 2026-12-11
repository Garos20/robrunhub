import type { ReactNode } from "react";

/** Título de sección editorial: número pequeño, titular condensado y una línea fina debajo. */
export function SectionTitle({ index, title, action, id }: { index: string; title: string; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end gap-x-6 gap-y-2 border-b pb-4">
      <span aria-hidden className="eyebrow pb-1.5">
        {index}
      </span>
      <h2 id={id} className="font-display text-4xl leading-none font-extrabold tracking-tight uppercase md:text-5xl">
        {title}
      </h2>
      {action && <div className="ml-auto">{action}</div>}
    </div>
  );
}

import type { ReactNode } from "react";

/** Línea de fuentes al pie de una página (las licencias piden citar con enlace). */
export function SourcesNote({ children }: { children: ReactNode }) {
  return <footer className="flex flex-col gap-1 text-xs text-muted-foreground">{children}</footer>;
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
      {children}
    </a>
  );
}

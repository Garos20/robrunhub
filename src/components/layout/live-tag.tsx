/** Etiqueta «En directo» con punto rojo parpadeante. */
export function LiveTag({ label }: { label: string }) {
  return (
    <span className="relative z-10 flex h-full shrink-0 items-center gap-2 bg-primary px-3 pr-5 font-heading text-[11px] font-bold tracking-[0.2em] text-primary-foreground uppercase [clip-path:polygon(0_0,100%_0,calc(100%-10px)_100%,0_100%)]">
      <span className="relative flex size-2" aria-hidden>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-danger opacity-80" />
        <span className="relative inline-flex size-2 rounded-full bg-danger" />
      </span>
      {label}
    </span>
  );
}

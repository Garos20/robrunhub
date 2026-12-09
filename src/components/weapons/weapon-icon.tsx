import type { WeaponCategory } from "@/lib/types/game";
import { cn } from "@/lib/utils";

// Siluetas simples por tipo de arma (dibujo propio, no son imágenes del juego).
const SHAPES: Partial<Record<WeaponCategory, React.ReactNode>> = {
  pistol: (
    <>
      <path d="M18 6h30v6H18z" />
      <path d="M19 12h10l-3 10h-9z" />
      <path d="M29 12v3.5q0 1.5 1.5 1.5H34v-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M44 4.5h2V6h-2z" />
    </>
  ),
  smg: (
    <>
      <path d="M4 8.5h7v1.5H4zM4 10h1.5v3H4z" />
      <path d="M11 6h34v7H11z" />
      <path d="M45 8.5h9v2.5h-9z" />
      <path d="M30 13h5v9h-5z" />
      <path d="M17 13h6l-2 8h-6z" />
      <path d="M20 4h6v2h-6z" />
    </>
  ),
  rifle: (
    <>
      <path d="M2 9l12-1.5V15L2 17.5z" />
      <path d="M14 6.5h30V13H14z" />
      <path d="M44 7.5h10v4.5H44z" />
      <path d="M54 9h8v1.5h-8z" />
      <path d="M30 13h5l2.5 8h-5z" />
      <path d="M19 13h5.5l-2 7H17z" />
      <path d="M21 4.5h9v2h-9z" />
    </>
  ),
  shotgun: (
    <>
      <path d="M2 10l12-1.5V15L2 17.5z" />
      <path d="M14 8h16v6.5H14z" />
      <path d="M30 8.5h32v2.5H30z" />
      <path d="M30 11.5h26v1.5H30z" />
      <path d="M37 11h12v4H37z" />
      <path d="M18 14.5h5l-2 6h-5z" />
    </>
  ),
  heavy: (
    <>
      <path d="M2 9l10-1.5V15l-8 1.5z" />
      <path d="M12 6h29v8H12z" />
      <path d="M41 8.5h21v2H41z" />
      <path d="M22 14h12v8H22z" />
      <path d="M14 14h5l-2 6h-5z" />
      <path d="M23 3.5h10V6H23z" />
      <path d="M52 10.5l-4 10M52 10.5l4 10" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </>
  ),
};

export function WeaponIcon({ category, className }: { category: WeaponCategory | null; className?: string }) {
  const shape = (category && SHAPES[category]) ?? SHAPES.rifle;
  return (
    <svg viewBox="0 0 64 24" fill="currentColor" aria-hidden className={cn("h-6 w-16", className)}>
      {shape}
    </svg>
  );
}

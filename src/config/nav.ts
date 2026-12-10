import type { Messages } from "next-intl";

type NavKey = Exclude<
  keyof Messages["Nav"],
  "label" | "openMenu" | "closeMenu" | "menuTitle"
>;

export type NavItem = { key: NavKey; href: string };

// Secciones del menú principal. El texto vive en messages/*.json (Nav.*).
export const mainNav: NavItem[] = [
  { key: "home", href: "/" },
  { key: "players", href: "/players" },
  { key: "servers", href: "/servers" },
  { key: "items", href: "/items" },
  { key: "map", href: "/map" },
  { key: "weapons", href: "/weapons" },
  { key: "compare", href: "/compare" },
  { key: "heists", href: "/heists" },
];

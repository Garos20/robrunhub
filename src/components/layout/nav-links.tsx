"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { mainNav } from "@/config/nav";
import { cn } from "@/lib/utils";

type NavLinksProps = {
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
};

/** Enlaces del menú. Sin `pathname` (prerender) no marca ninguno como activo. */
export function NavList({
  orientation = "horizontal",
  onNavigate,
  pathname = null,
}: NavLinksProps & { pathname?: string | null }) {
  const t = useTranslations("Nav");

  return (
    <ul
      className={cn(
        "flex",
        orientation === "horizontal" ? "items-center gap-1" : "flex-col gap-1",
      )}
    >
      {mainNav.map((item) => {
        const active =
          pathname !== null &&
          (item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`));
        return (
          <li key={item.key}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "block rounded-md px-3 py-2 text-sm font-medium transition-colors",
                "text-muted-foreground hover:bg-muted hover:text-foreground",
                active && "bg-accent text-accent-foreground hover:bg-accent",
                orientation === "vertical" && "text-base",
              )}
            >
              {t(item.key)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Enlaces con el activo resaltado según la URL (envolver en <Suspense>). */
export function NavLinks(props: NavLinksProps) {
  const pathname = usePathname();
  return <NavList {...props} pathname={pathname} />;
}

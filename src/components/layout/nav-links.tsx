"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { mainNav } from "@/config/nav";
import { cn } from "@/lib/utils";

type NavLinksProps = {
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
};

const pad = (i: number) => String(i + 1).padStart(2, "0");

/** Enlaces del menú. Sin `pathname` (prerender) no marca ninguno como activo. */
export function NavList({
  orientation = "horizontal",
  onNavigate,
  pathname = null,
}: NavLinksProps & { pathname?: string | null }) {
  const t = useTranslations("Nav");
  const vertical = orientation === "vertical";

  return (
    <ul className={cn("flex", vertical ? "flex-col" : "h-full items-stretch")}>
      {mainNav.map((item, i) => {
        const active =
          pathname !== null &&
          (item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`));
        return (
          <li key={item.key} className={cn(!vertical && "flex")}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-1.5 font-heading font-semibold tracking-[0.08em] uppercase transition-colors",
                vertical
                  ? "border-b border-border/60 py-3.5 text-2xl"
                  : "px-3 text-[15px] text-muted-foreground hover:text-foreground",
                active && "text-foreground",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "font-mono font-normal tracking-normal text-primary/60 group-hover:text-primary",
                  vertical ? "w-9 text-sm" : "hidden text-[10px] xl:inline",
                  active && "text-primary",
                )}
              >
                {pad(i)}
              </span>
              {t(item.key)}
              {!vertical && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-3 bottom-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100",
                    active && "scale-x-100",
                  )}
                />
              )}
              {vertical && active && <span aria-hidden className="ml-auto hazard h-2 w-8" />}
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

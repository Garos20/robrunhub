import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { LiveTicker, TickerShell } from "./live-ticker";
import { LocaleSwitcher } from "./locale-switcher";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NavLinks, NavList } from "./nav-links";

export async function SiteHeader() {
  const t = await getTranslations();

  return (
    <>
      <Suspense fallback={<TickerShell label={t("Ticker.live")} />}>
        <LiveTicker />
      </Suspense>
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md supports-backdrop-filter:bg-background/65">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4">
          <MobileNav />
          <Link href="/" aria-label={t("Brand.home")} className="shrink-0">
            <Logo />
          </Link>
          <nav aria-label={t("Nav.label")} className="ml-8 hidden h-full lg:block">
            <Suspense fallback={<NavList />}>
              <NavLinks />
            </Suspense>
          </nav>
          <div className="ml-auto">
            <LocaleSwitcher />
          </div>
        </div>
        <div aria-hidden className="h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      </header>
    </>
  );
}

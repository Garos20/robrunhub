import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";

/** Marca de la web: placa ámbar con iniciales y rótulo tipo plantilla. */
export async function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const t = await getTranslations("Brand");
  const lg = size === "lg";
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden
        className={cn(
          "hud-cut grid place-items-center bg-primary font-display font-black text-primary-foreground [--cut:7px]",
          lg ? "size-14 text-3xl" : "size-9 text-xl",
        )}
      >
        {t("initials")}
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn("font-display font-black tracking-wide uppercase", lg ? "text-4xl" : "text-xl")}>
          {t("logoTop")}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5">
          <span className={cn("font-heading font-bold tracking-[0.4em] text-primary uppercase", lg ? "text-sm" : "text-[10px]")}>
            {t("logoBottom")}
          </span>
          <span aria-hidden className={cn("hazard", lg ? "h-2 w-14" : "h-1.5 w-7")} />
        </span>
      </span>
    </span>
  );
}

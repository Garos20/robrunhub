import { getTranslations } from "next-intl/server";

export async function SiteFooter() {
  const t = await getTranslations("Footer");

  return (
    <footer className="mt-auto border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p className="font-medium text-foreground/80">{t("copyright")}</p>
        <p className="max-w-xl text-xs md:text-right">{t("disclaimer")}</p>
      </div>
    </footer>
  );
}

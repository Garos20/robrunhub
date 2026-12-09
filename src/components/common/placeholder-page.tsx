import { ConstructionIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

type PlaceholderPageProps = { title: string };

// Página provisional para secciones que llegan en fases posteriores.
export async function PlaceholderPage({ title }: PlaceholderPageProps) {
  const t = await getTranslations("Placeholder");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:py-16">
      <h1 className="text-3xl font-bold uppercase md:text-5xl">{title}</h1>
      <div className="mt-8 flex items-start gap-4 rounded-xl border border-dashed bg-card/50 p-6">
        <ConstructionIcon className="mt-0.5 size-6 shrink-0 text-primary" />
        <div>
          <p className="font-semibold">{t("title")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("body")}</p>
        </div>
      </div>
    </div>
  );
}

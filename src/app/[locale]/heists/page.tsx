import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { HeistsTable } from "@/components/heists/heists-table";
import { getHeists } from "@/lib/data/game";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Heists");
  return { title: t("title"), description: t("subtitle") };
}

async function HeistsList() {
  const [t, result] = await Promise.all([getTranslations("Heists"), getHeists()]);
  if (!result.ok) return <LoadError />;
  if (result.data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        {t("empty")}
      </p>
    );
  }
  return <HeistsTable heists={result.data} />;
}

export default async function HeistsPage() {
  const t = await getTranslations("Heists");
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:py-14">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <Suspense fallback={<SkeletonBlock className="h-72" />}>
        <HeistsList />
      </Suspense>
    </div>
  );
}

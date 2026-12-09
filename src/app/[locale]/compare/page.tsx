import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { WeaponCompare } from "@/components/weapons/weapon-compare";
import { getWeapons } from "@/lib/data/game";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Compare");
  return { title: t("title"), description: t("subtitle") };
}

async function Comparator() {
  const [t, result] = await Promise.all([getTranslations("Compare"), getWeapons()]);
  if (!result.ok) return <LoadError />;
  if (result.data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        {t("noWeapons")}
      </p>
    );
  }
  // La selección se lee de la URL (?w=…) en el cliente.
  return <WeaponCompare weapons={result.data} />;
}

export default async function ComparePage() {
  const t = await getTranslations("Compare");
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:py-14">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <Suspense fallback={<SkeletonBlock className="h-40" />}>
        <Comparator />
      </Suspense>
    </div>
  );
}

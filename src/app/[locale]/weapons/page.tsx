import { Suspense } from "react";
import type { Metadata } from "next";
import { ScaleIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { Button } from "@/components/ui/button";
import { WeaponsBrowser } from "@/components/weapons/weapons-browser";
import { Link } from "@/i18n/navigation";
import { getWeapons } from "@/lib/data/game";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Weapons");
  return { title: t("title"), description: t("subtitle") };
}

async function WeaponsList() {
  const [t, result] = await Promise.all([getTranslations("Weapons"), getWeapons()]);
  if (!result.ok) return <LoadError />;
  if (result.data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        {t("empty")}
      </p>
    );
  }
  return <WeaponsBrowser weapons={result.data} />;
}

export default async function WeaponsPage() {
  const t = await getTranslations("Weapons");
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:py-14">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button variant="outline" render={<Link href="/compare" />} nativeButton={false}>
            <ScaleIcon />
            {t("compare")}
          </Button>
        }
      />
      <Suspense fallback={<SkeletonBlock className="h-72" />}>
        <WeaponsList />
      </Suspense>
    </div>
  );
}

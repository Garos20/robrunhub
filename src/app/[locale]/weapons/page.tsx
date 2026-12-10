import { Suspense } from "react";
import type { Metadata } from "next";
import { ScaleIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { MoreInfo } from "@/components/common/more-info";
import { PageHeader } from "@/components/common/page-header";
import { QuickGuide } from "@/components/common/quick-guide";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { Button } from "@/components/ui/button";
import { WeaponHighlights } from "@/components/weapons/weapon-highlights";
import { WeaponsBrowser } from "@/components/weapons/weapons-browser";
import { Link } from "@/i18n/navigation";
import { getWeapons } from "@/lib/data/game";
import { GAME_DATA_VERSION, ROBRUNWIKI_URL } from "@/lib/game-version";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Weapons");
  return { title: t("title"), description: t("subtitle") };
}

async function WeaponsList() {
  const [t, result] = await Promise.all([getTranslations("Weapons"), getWeapons()]);
  if (!result.ok) return <LoadError />;
  if (result.data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      <WeaponHighlights weapons={result.data} />
      <WeaponsBrowser weapons={result.data} />
    </div>
  );
}

export default async function WeaponsPage() {
  const [t, tc] = await Promise.all([getTranslations("Weapons"), getTranslations("Common")]);
  const glossary = ["dps", "damage", "pellets", "range", "tier"] as const;
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 md:py-14">
      <PageHeader
        image="/backgrounds/weapons.webp"
        navKey="weapons"
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button variant="outline" render={<Link href="/compare" />} nativeButton={false}>
            <ScaleIcon />
            {t("compare")}
          </Button>
        }
      />
      <Suspense fallback={<SkeletonBlock className="h-96" />}>
        <WeaponsList />
      </Suspense>
      <QuickGuide beginner={t.raw("tips.beginner") as string[]} veteran={t.raw("tips.veteran") as string[]} />
      <MoreInfo>
        {glossary.map((k) => (
          <p key={k}>{t(`glossary.${k}`)}</p>
        ))}
        <p>{t("mkNote")}</p>
      </MoreInfo>
      <SourcesNote>
        <p>{t.rich("sources", { wiki: (c) => <ExternalLink href={ROBRUNWIKI_URL}>{c}</ExternalLink> })}</p>
        <p>{tc("gameVersion", { version: GAME_DATA_VERSION })}</p>
      </SourcesNote>
    </div>
  );
}

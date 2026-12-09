import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlaceholderPage } from "@/components/common/placeholder-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Nav");
  return { title: t("weapons") };
}

export default async function WeaponsPage() {
  const t = await getTranslations("Nav");
  return <PlaceholderPage title={t("weapons")} />;
}

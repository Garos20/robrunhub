import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10 md:py-14">{children}</div>;
}

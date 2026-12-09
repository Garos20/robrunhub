import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { AdminGate } from "@/components/admin/admin-gate";
import { ItemForm } from "@/components/admin/item-form";
import { Link } from "@/i18n/navigation";
import { getWeaponById } from "@/lib/data/admin";
import { localized } from "@/lib/types/game";

type Props = PageProps<"/[locale]/admin/weapons/[id]">;

async function Editor({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const [t, locale] = await Promise.all([getTranslations("Admin"), getLocale()]);
  const item = id === "new" ? null : await getWeaponById(id);
  if (id !== "new" && !item) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">{t("weapons")}</p>
        <h1 className="mt-1 text-3xl font-bold uppercase">
          {item ? localized(item, locale).name : t("new")}
        </h1>
      </div>
      <ItemForm kind="weapon" item={item} />
    </div>
  );
}

export default async function Page({ params }: Props) {
  const t = await getTranslations("Admin");
  return (
    <>
      <Link
        href="/admin"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t("backToList")}
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}>
        <AdminGate>
          <Editor params={params} />
        </AdminGate>
      </Suspense>
    </>
  );
}

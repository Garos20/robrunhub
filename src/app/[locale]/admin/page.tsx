import { Suspense } from "react";
import { PencilIcon, PlusIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { AdminGate } from "@/components/admin/admin-gate";
import { DeleteButton } from "@/components/admin/delete-button";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/game/status-badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { listForAdmin } from "@/lib/data/admin";
import { localized } from "@/lib/types/game";

async function Section({ table }: { table: "weapons" | "heists" }) {
  const [t, locale, rows] = await Promise.all([getTranslations("Admin"), getLocale(), listForAdmin(table)]);
  const base = table === "weapons" ? "/admin/weapons" : "/admin/heists";

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold uppercase">{t(table)}</h2>
        <Button size="sm" render={<Link href={`${base}/new`} />} nativeButton={false}>
          <PlusIcon />
          {t("new")}
        </Button>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {rows.map((row) => {
            const name = localized({ ...row, description_en: null, description_es: null }, locale).name;
            return (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{name}</p>
                  <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                    <span>{row.slug}</span>
                    <StatusBadge status={row.status} />
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" render={<Link href={`${base}/${row.id}`} />} nativeButton={false}>
                    <PencilIcon />
                    {t("edit")}
                  </Button>
                  <DeleteButton table={table} id={row.id} name={name} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

async function AdminHome({ searchParams }: Pick<PageProps<"/[locale]/admin">, "searchParams">) {
  const { error } = await searchParams;
  return (
    <AdminGate authError={error === "auth"}>
      <Section table="weapons" />
      <Section table="heists" />
    </AdminGate>
  );
}

export default async function AdminPage({ searchParams }: PageProps<"/[locale]/admin">) {
  const t = await getTranslations("Admin");
  return (
    <>
      <PageHeader title={t("title")} />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-card" />}>
        <AdminHome searchParams={searchParams} />
      </Suspense>
    </>
  );
}

"use client";

import { Trash2Icon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { deleteItem } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";

export function DeleteButton({ table, id, name }: { table: "weapons" | "heists"; id: string; name: string }) {
  const t = useTranslations("Admin");
  const locale = useLocale();
  return (
    <form
      action={deleteItem}
      onSubmit={(e) => {
        if (!window.confirm(t("deleteConfirm", { name }))) e.preventDefault();
      }}
    >
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="locale" value={locale} />
      <Button type="submit" variant="ghost" size="sm" className="text-destructive">
        <Trash2Icon />
        {t("delete")}
      </Button>
    </form>
  );
}

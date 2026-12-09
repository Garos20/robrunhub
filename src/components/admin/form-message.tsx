"use client";

import { useTranslations } from "next-intl";
import type { FormState } from "@/app/[locale]/admin/actions";

export function FormMessage({
  state,
  fieldLabel,
}: {
  state: Extract<FormState, { status: "error" }>;
  fieldLabel?: (field: string) => string;
}) {
  const t = useTranslations("Admin");
  const text =
    state.code === "config"
      ? t("notConfigured")
      : state.code === "forbidden"
        ? t("notAllowed")
        : state.code === "invalid"
          ? t("invalidField", { field: fieldLabel?.(state.field ?? "") ?? state.field ?? "" })
          : t("saveError", { message: state.message ?? "" });
  return (
    <p role="alert" className="text-sm text-destructive">
      {text}
    </p>
  );
}

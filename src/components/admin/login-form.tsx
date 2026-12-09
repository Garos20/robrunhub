"use client";

import { useActionState } from "react";
import { MailIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { requestMagicLink, type FormState } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "./form-message";

export function LoginForm({ authError }: { authError: boolean }) {
  const t = useTranslations("Admin");
  const locale = useLocale();
  const [state, action, pending] = useActionState<FormState, FormData>(requestMagicLink, {
    status: "idle",
  });

  return (
    <form action={action} className="flex max-w-sm flex-col gap-4 rounded-xl border bg-card p-6">
      <div>
        <h2 className="text-xl font-semibold uppercase">{t("loginTitle")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("loginHint")}</p>
      </div>
      <input type="hidden" name="locale" value={locale} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">{t("email")}</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <Button type="submit" disabled={pending}>
        <MailIcon />
        {t("sendLink")}
      </Button>
      {state.status === "sent" ? (
        <p role="status" className="text-sm text-accent-foreground">
          {t("linkSent")}
        </p>
      ) : state.status === "error" ? (
        <FormMessage state={state} />
      ) : (
        authError && (
          <p role="alert" className="text-sm text-destructive">
            {t("loginError")}
          </p>
        )
      )}
    </form>
  );
}

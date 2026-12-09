import type { ReactNode } from "react";
import { LogOutIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { signOut } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { getAdminSession, isAdminConfigured } from "@/lib/auth/admin";
import { LoginForm } from "./login-form";

/** Solo muestra el contenido a la cuenta de administración; si no, el login. */
export async function AdminGate({ authError = false, children }: { authError?: boolean; children: ReactNode }) {
  const [t, locale] = await Promise.all([getTranslations("Admin"), getLocale()]);
  if (!isAdminConfigured()) {
    return <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">{t("notConfigured")}</p>;
  }

  const { user, isAdmin } = await getAdminSession();
  if (!user) return <LoginForm authError={authError} />;

  const signOutForm = (
    <form action={signOut}>
      <input type="hidden" name="locale" value={locale} />
      <Button type="submit" variant="outline" size="sm">
        <LogOutIcon />
        {t("signOut")}
      </Button>
    </form>
  );

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl border bg-card p-6">
        <p className="text-sm">{t("notAllowed")}</p>
        {signOutForm}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>{t("signedInAs", { email: user.email ?? "" })}</span>
        {signOutForm}
      </div>
      {children}
    </div>
  );
}

"use client";

import { useActionState } from "react";
import { InfoIcon, SearchIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { lookupPlayer, type LookupState } from "@/app/[locale]/players/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PlayerSearch() {
  const t = useTranslations("Players");
  const locale = useLocale();
  const [state, action, pending] = useActionState<LookupState, FormData>(lookupPlayer, {
    status: "idle",
  });

  return (
    <form action={action} className="flex flex-col gap-3 rounded-xl border bg-card p-5">
      <input type="hidden" name="locale" value={locale} />
      <label htmlFor="player-q" className="text-sm font-medium">
        {t("searchLabel")}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="player-q"
            name="q"
            required
            autoComplete="off"
            spellCheck={false}
            placeholder={t("searchPlaceholder")}
            aria-describedby="player-q-hint"
            className="h-10 pl-9"
          />
        </div>
        <Button type="submit" size="lg" disabled={pending} className="h-10">
          {pending ? t("searching") : t("search")}
        </Button>
      </div>
      <p id="player-q-hint" className="text-xs break-words text-muted-foreground">
        {t("searchHint")}
      </p>
      {state.status === "error" && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm">
          {t(`errors.${state.code}`)}
        </p>
      )}
      <p className="flex gap-2 text-xs text-muted-foreground">
        <InfoIcon className="mt-px size-3.5 shrink-0" aria-hidden />
        {t("whyNoName")}
      </p>
    </form>
  );
}

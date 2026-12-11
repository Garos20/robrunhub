"use client";

import { useActionState } from "react";
import { ArrowRightIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { lookupPlayer, type LookupState } from "@/app/[locale]/players/actions";

/** Buscador de perfiles: una sola línea grande, sin caja. */
export function PlayerSearch() {
  const t = useTranslations("Players");
  const locale = useLocale();
  const [state, action, pending] = useActionState<LookupState, FormData>(lookupPlayer, {
    status: "idle",
  });

  return (
    <form action={action} className="mt-10 max-w-2xl">
      <input type="hidden" name="locale" value={locale} />
      <label htmlFor="player-q" className="sr-only">
        {t("searchLabel")}
      </label>
      <div className="flex items-end gap-4 border-b-2 border-foreground/60 pb-3 transition-colors focus-within:border-primary">
        <input
          id="player-q"
          name="q"
          required
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={t("searchPlaceholder")}
          aria-describedby="player-q-hint"
          className="min-w-0 flex-1 bg-transparent text-xl outline-none placeholder:text-muted-foreground md:text-2xl"
        />
        <button
          type="submit"
          disabled={pending}
          className="group inline-flex shrink-0 items-center gap-2 font-heading text-lg font-semibold tracking-[0.14em] uppercase transition-colors hover:text-primary disabled:opacity-60"
        >
          {pending ? t("searching") : t("search")}
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </button>
      </div>
      <p id="player-q-hint" className="mt-3 font-mono text-xs break-words text-muted-foreground">
        {t("searchHint")}
      </p>
      {state.status === "error" && (
        <p role="alert" className="mt-4 border-l-2 border-danger pl-3 text-sm">
          {t(`errors.${state.code}`)}
        </p>
      )}
    </form>
  );
}

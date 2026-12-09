"use client";

import { useActionState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { saveHeist, saveWeapon, type FormState } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import {
  DATA_STATUSES,
  RISK_LEVELS,
  WEAPON_CATEGORIES,
  WEAPON_STATS,
  type Heist,
  type Weapon,
} from "@/lib/types/game";
import { FormMessage } from "./form-message";

type Props = { kind: "weapon"; item: Weapon | null } | { kind: "heist"; item: Heist | null };

const HEIST_NUMBERS = [
  "loot_min",
  "loot_max",
  "players_min",
  "players_max",
  "players_recommended",
  "duration_minutes",
] as const;

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function ItemForm(props: Props) {
  const t = useTranslations("Admin");
  const tf = useTranslations("Admin.fields");
  const tw = useTranslations("Weapons");
  const th = useTranslations("Heists");
  const tc = useTranslations("Common");
  const locale = useLocale();
  const [state, action, pending] = useActionState<FormState, FormData>(
    props.kind === "weapon" ? saveWeapon : saveHeist,
    { status: "idle" },
  );
  const item = props.item;
  const value = (key: string) => {
    const v = item ? (item as Record<string, unknown>)[key] : null;
    return v === null || v === undefined ? "" : String(v);
  };

  function labelFor(field: string): string {
    if ((WEAPON_STATS as readonly string[]).includes(field)) {
      return tw(`statLabels.${field as (typeof WEAPON_STATS)[number]}`);
    }
    return tf(field as Parameters<typeof tf>[0]);
  }

  const numberInput = (name: string, integer: boolean) => (
    <Field id={name} label={labelFor(name)}>
      <Input
        id={name}
        name={name}
        type="number"
        min={0}
        step={integer ? 1 : "any"}
        inputMode={integer ? "numeric" : "decimal"}
        defaultValue={value(name)}
        placeholder={tc("pending")}
      />
    </Field>
  );

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="locale" value={locale} />
      {item && <input type="hidden" name="id" value={item.id} />}
      <p className="text-sm text-muted-foreground">{t("fieldHelpEmpty")}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="name_en" label={tf("name_en")}>
          <Input id="name_en" name="name_en" required defaultValue={value("name_en")} />
        </Field>
        <Field id="name_es" label={tf("name_es")}>
          <Input id="name_es" name="name_es" defaultValue={value("name_es")} />
        </Field>
        <Field id="slug" label={tf("slug")} hint={tf("slugHint")}>
          <Input
            id="slug"
            name="slug"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            defaultValue={value("slug")}
          />
        </Field>
        <Field id="status" label={tf("status")}>
          <NativeSelect id="status" name="status" defaultValue={value("status") || "pendiente"}>
            {DATA_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === "verificado" ? tc("verified") : tc("unverified")}
              </option>
            ))}
          </NativeSelect>
        </Field>

        {props.kind === "weapon" ? (
          <>
            <Field id="category" label={tf("category")}>
              <NativeSelect id="category" name="category" defaultValue={value("category")}>
                <option value="">{tf("unset")}</option>
                {WEAPON_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {tw(`categories.${c}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {WEAPON_STATS.map((s) =>
              numberInput(s, s === "magazine_size" || s === "price"),
            )}
          </>
        ) : (
          <>
            <Field id="risk" label={tf("risk")}>
              <NativeSelect id="risk" name="risk" defaultValue={value("risk")}>
                <option value="">{tf("unset")}</option>
                {RISK_LEVELS.map((r) => (
                  <option key={r} value={r}>
                    {th(`risks.${r}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {HEIST_NUMBERS.map((n) => numberInput(n, true))}
          </>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="description_en" label={tf("description_en")}>
          <Textarea id="description_en" name="description_en" rows={4} defaultValue={value("description_en")} />
        </Field>
        <Field id="description_es" label={tf("description_es")}>
          <Textarea id="description_es" name="description_es" rows={4} defaultValue={value("description_es")} />
        </Field>
        <Field id="image_url" label={tf("image_url")}>
          <Input id="image_url" name="image_url" type="url" defaultValue={value("image_url")} />
        </Field>
        <Field id="source_url" label={tf("source_url")}>
          <Input id="source_url" name="source_url" type="url" defaultValue={value("source_url")} />
        </Field>
      </div>

      {state.status === "error" && <FormMessage state={state} fieldLabel={labelFor} />}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? t("saving") : t("save")}
        </Button>
        <Button variant="outline" render={<Link href="/admin" />} nativeButton={false}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}

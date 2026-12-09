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
import { DATA_STATUSES, GEAR, WEAPON_CATEGORIES, type Heist, type Weapon } from "@/lib/types/game";
import { FormMessage } from "./form-message";

type Props = { kind: "weapon"; item: Weapon | null } | { kind: "heist"; item: Heist | null };

const HEIST_NUMBERS = ["loot_min", "loot_max", "time_seconds"] as const;

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Check({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={checked} className="size-4 accent-primary" />
      {label}
    </label>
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
  const labelFor = (field: string) => tf(field as Parameters<typeof tf>[0]);

  const numberInput = (name: string) => (
    <Field key={name} id={name} label={labelFor(name)}>
      <Input
        id={name}
        name={name}
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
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
          <Input id="slug" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={value("slug")} />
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
            {numberInput("pellets")}
            {numberInput("buy_price")}
            <div className="flex flex-col justify-end gap-2">
              <Check name="buy_price_confirmed" label={tf("buy_price_confirmed")} checked={props.item?.buy_price_confirmed ?? false} />
              <Check name="loot_only" label={tf("loot_only")} checked={props.item?.loot_only ?? false} />
              <Check name="beginner_pick" label={tf("beginner_pick")} checked={props.item?.beginner_pick ?? false} />
            </div>
          </>
        ) : (
          <>
            <Field id="district" label={tf("district")}>
              <Input id="district" name="district" defaultValue={value("district")} />
            </Field>
            {HEIST_NUMBERS.map((n) => numberInput(n))}
            <fieldset className="flex flex-col gap-2 sm:col-span-2">
              <legend className="mb-1 text-sm font-medium">{tf("gear")}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {GEAR.map((g) => (
                  <label key={g} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="gear"
                      value={g}
                      defaultChecked={props.item?.gear.includes(g) ?? false}
                      className="size-4 accent-primary"
                    />
                    {th(`gearLabels.${g}`)}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}
      </div>

      {props.kind === "weapon" && <p className="text-xs text-muted-foreground">{t("marksNote")}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="description_en" label={tf("description_en")}>
          <Textarea id="description_en" name="description_en" rows={3} defaultValue={value("description_en")} />
        </Field>
        <Field id="description_es" label={tf("description_es")}>
          <Textarea id="description_es" name="description_es" rows={3} defaultValue={value("description_es")} />
        </Field>
        {props.kind === "heist" && (
          <>
            <Field id="notes_en" label={tf("notes_en")}>
              <Textarea id="notes_en" name="notes_en" rows={2} defaultValue={value("notes_en")} />
            </Field>
            <Field id="notes_es" label={tf("notes_es")}>
              <Textarea id="notes_es" name="notes_es" rows={2} defaultValue={value("notes_es")} />
            </Field>
          </>
        )}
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

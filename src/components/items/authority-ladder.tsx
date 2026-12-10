"use client";

import { useMemo, useState } from "react";
import { CheckIcon, LockIcon, PenToolIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { GameImage } from "@/components/game/game-image";
import { Link } from "@/i18n/navigation";
import { type AuthorityStep, type Item, itemDescription, itemName } from "@/lib/types/items";
import { cn } from "@/lib/utils";
import { RARITY_STYLE } from "./item-style";

const MAX_YEARS = 9999;

/** Escalera de autoridad como en el juego: del primer tatuaje al último, con la máscara al lado. */
export function AuthorityLadder({ steps, items }: { steps: AuthorityStep[]; items: Item[] }) {
  const t = useTranslations("Items.authority");
  const ti = useTranslations("Items");
  const locale = useLocale();
  const [input, setInput] = useState("");
  const myYears = Math.min(MAX_YEARS, Math.max(0, Math.floor(Number(input) || 0)));

  const byGameId = useMemo(() => new Map(items.map((i) => [i.game_id, i])), [items]);
  const tattooSteps = steps.filter((s) => s.tattoo_id && byGameId.has(s.tattoo_id));
  const total = tattooSteps.length;
  const reached = tattooSteps.filter((s) => s.years <= myYears).length;
  const next = tattooSteps.find((s) => s.years > myYears);
  const nextItem = next?.tattoo_id ? byGameId.get(next.tattoo_id) : undefined;
  const setItem = items.find((i) => i.category === "tattoos" && !/_grade_/.test(i.game_id));
  const onLadder = new Set(tattooSteps.map((s) => s.tattoo_id));
  const offLadder = items.filter((i) => i.category === "tattoos" && /_grade_/.test(i.game_id) && !onLadder.has(i.game_id));

  const unlockLabel = (u: AuthorityStep["unlocks"][number]) => {
    const item = u.item ? byGameId.get(u.id) : undefined;
    const name = locale === "es" ? u.name_es : u.name_en;
    return item ? (
      <Link href={`/items/${item.slug}`} className="underline decoration-primary/40 underline-offset-2 hover:text-primary">
        {name}
      </Link>
    ) : (
      name
    );
  };

  let tattooNumber = 0;

  return (
    <section aria-labelledby="authority-title" className="flex flex-col gap-6">
      <div>
        <h2 id="authority-title" className="flex items-center gap-3 font-heading text-2xl font-bold uppercase">
          <span aria-hidden className="hazard h-4 w-8" />
          {t("title")}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{t("intro")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        {/* Panel lateral: cómo se consiguen y mis años */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:order-2 lg:self-start">
          <div className="hud-panel flex flex-col gap-3 p-5">
            <h3 className="hud-label">{t("howTitle")}</h3>
            <ul className="flex flex-col gap-2 text-sm">
              {(["how1", "how2", "how3", "how4"] as const).map((k) => (
                <li key={k} className="flex gap-2">
                  <span aria-hidden className="mt-1.5 size-1.5 shrink-0 bg-primary" />
                  <span>{t(k)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="hud-panel flex flex-col gap-3 p-5">
            <label htmlFor="my-authority" className="hud-label">
              {t("myYears")}
            </label>
            <div className="flex items-center border bg-black/40 focus-within:border-primary">
              <input
                id="my-authority"
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_YEARS}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="0"
                className="h-11 w-full bg-transparent px-3 font-heading text-2xl font-bold tabular-nums focus-visible:outline-none"
              />
              <span className="px-3 font-display text-2xl font-black text-primary">#</span>
            </div>
            <div className="h-2 bg-black/50 p-px" aria-hidden>
              <span className="hazard block h-full" style={{ width: `${total ? (reached / total) * 100 : 0}%` }} />
            </div>
            <p className="text-sm" aria-live="polite">
              {t("reachedCount", { count: reached, total })}
            </p>
            <p className="text-sm text-muted-foreground">
              {next && nextItem
                ? t("next", { name: itemName(nextItem, locale), years: next.years - myYears })
                : t("allDone")}
            </p>
          </div>
        </aside>

        {/* Escalera: del primer escalón al último */}
        <ol className="relative flex flex-col gap-3 before:absolute before:inset-y-2 before:left-[2.25rem] before:w-px before:bg-border lg:order-1">
          {steps.map((step) => {
            const item = step.tattoo_id ? byGameId.get(step.tattoo_id) : undefined;
            const done = step.years <= myYears;
            const isNext = step === next;
            const marker = (
              <div className="relative z-10 flex w-[4.5rem] shrink-0 flex-col items-center pt-3">
                <span
                  className={cn(
                    "flex min-w-14 items-baseline justify-center gap-0.5 border bg-background px-1.5 py-1.5 font-heading text-xl leading-none font-bold tabular-nums",
                    done ? "border-primary text-primary" : isNext ? "border-primary/60" : "text-muted-foreground",
                  )}
                >
                  {step.years}
                  <span className="text-xs text-primary">#</span>
                </span>
              </div>
            );

            if (!item) {
              // Escalón sin tatuaje: solo desbloqueos de envíos
              return (
                <li key={step.years} className="flex items-start gap-3">
                  {marker}
                  <p className="flex-1 border border-dashed px-4 py-2.5 text-sm text-muted-foreground">
                    <span className="hud-label mr-2">{t("unlockOnly")}</span>
                    {step.unlocks.map((u, i) => (
                      <span key={u.id}>
                        {i > 0 && " · "}
                        {unlockLabel(u)}
                      </span>
                    ))}
                  </p>
                </li>
              );
            }

            tattooNumber++;
            const name = itemName(item, locale);
            const description = itemDescription(item, locale);
            const mask = step.mask_image ? step : null;
            const maskStyle = mask?.mask_rarity ? RARITY_STYLE[mask.mask_rarity] : null;
            return (
              <li key={step.years} id={`authority-${step.years}`} className="flex scroll-mt-28 items-start gap-3">
                {marker}
                <div className={cn("grid flex-1 gap-3", mask && "xl:grid-cols-[1fr_15rem]")}>
                  <article
                    className={cn(
                      "hud-panel flex flex-col gap-4 p-4 sm:flex-row",
                      done && "border-primary/60",
                      isNext && "border-primary",
                    )}
                  >
                    <Link
                      href={`/items/${item.slug}`}
                      className="grid h-24 w-32 shrink-0 place-items-center self-center bg-black/40 sm:self-start"
                    >
                      <GameImage
                        src={item.image_url}
                        alt={name}
                        className={cn("max-h-24 max-w-32", !done && myYears > 0 && "opacity-60 grayscale")}
                        fallback={<PenToolIcon className="size-8 text-muted-foreground/50" aria-hidden />}
                      />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <p className="hud-label flex flex-wrap items-center gap-x-2">
                        <span>{t("tattooN", { n: tattooNumber, total })}</span>
                        {setItem && <span className="text-muted-foreground">· {itemName(setItem, locale)}</span>}
                      </p>
                      <h3 className="flex flex-wrap items-baseline gap-x-2 font-heading text-xl font-bold uppercase">
                        <Link href={`/items/${item.slug}`} className="hover:text-primary">
                          {name}
                        </Link>
                        {locale === "es" && item.name_es && item.name_es !== item.name_en && (
                          <span className="text-xs font-normal text-muted-foreground normal-case">{item.name_en}</span>
                        )}
                      </h3>
                      {description && <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>}
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 border px-2 py-0.5 font-heading text-xs font-semibold tracking-wider uppercase",
                            done ? "border-primary bg-primary/15 text-primary" : "border-primary/40",
                          )}
                        >
                          {done ? <CheckIcon className="size-3.5" aria-hidden /> : <LockIcon className="size-3" aria-hidden />}
                          {done ? t("reached") : t("cost", { years: step.years })}
                        </span>
                        {step.unlocks.length > 0 && (
                          <span className="text-xs text-muted-foreground">
                            {t("alsoUnlocks")}:{" "}
                            {step.unlocks.map((u, i) => (
                              <span key={u.id}>
                                {i > 0 && " · "}
                                {unlockLabel(u)}
                              </span>
                            ))}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>

                  {mask && (
                    <article
                      className={cn(
                        "hud-panel flex items-center gap-4 p-4 xl:flex-col xl:justify-center xl:text-center",
                        maskStyle?.border,
                      )}
                    >
                      <div className={cn("grid size-28 shrink-0 place-items-center bg-gradient-to-b to-transparent", maskStyle?.glow)}>
                        <GameImage
                          src={mask.mask_image}
                          alt={(locale === "es" ? mask.mask_name_es : mask.mask_name_en) ?? ""}
                          className="max-h-28"
                          fallback={null}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <p className="hud-label">{t("mask")}</p>
                        <h3 className="font-heading text-xl font-bold uppercase">
                          {(locale === "es" ? mask.mask_name_es : mask.mask_name_en) ?? mask.mask_name_en}
                        </h3>
                        {mask.mask_rarity && (
                          <p className={cn("font-heading text-xs font-semibold tracking-wider uppercase", maskStyle?.text)}>
                            {ti(`rarities.${mask.mask_rarity}`)}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">{t("cost", { years: mask.years })}</p>
                      </div>
                    </article>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {offLadder.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="hud-label">{t("offLadderTitle")}</h3>
          <p className="-mt-1 text-sm text-muted-foreground">{t("offLadderHint")}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {offLadder.map((item) => (
              <li key={item.id}>
                <Link href={`/items/${item.slug}`} className="hud-panel flex flex-col gap-1 p-4 hover:border-primary/40">
                  <span className="flex items-center gap-2 font-heading text-lg font-bold uppercase">
                    {itemName(item, locale)}
                    <span className="border border-hazard/50 px-1.5 font-mono text-[10px] text-hazard">{t("pending")}</span>
                  </span>
                  <span className="text-sm text-muted-foreground">{itemDescription(item, locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

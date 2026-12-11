import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowLeftIcon, ArrowRightIcon, KeyRoundIcon, MapIcon, RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { LoadError } from "@/components/common/load-error";
import { SkeletonBlock } from "@/components/common/skeleton-block";
import { ExternalLink, SourcesNote } from "@/components/common/sources-note";
import { GameImage } from "@/components/game/game-image";
import { PendingValue } from "@/components/game/pending-value";
import { HeistFloorPlan } from "@/components/heists/heist-floor-plan";
import { CloseupPhoto, HeistPhotoFigure, HeistPoster } from "@/components/heists/heist-photo";
import { GEAR_ICONS, TIER_STYLE } from "@/components/heists/heist-style";
import { Duration } from "@/components/heists/heists-list";
import { NO_RARITY, RARITY_STYLE } from "@/components/items/item-style";
import { ClassIcon, KindIcon } from "@/components/map/loot-style";
import { Link } from "@/i18n/navigation";
import { getHeists } from "@/lib/data/game";
import { getItems } from "@/lib/data/items";
import { getMapData } from "@/lib/data/map";
import { heistGuide, type GuideGroup } from "@/lib/heist-guide";
import { HEIST_PHOTOS } from "@/lib/heist-photos";
import { DISTRICT_STYLE, layerOfClass, type DistrictKey } from "@/lib/map-layout";
import { heistTier, localized } from "@/lib/types/game";
import type { Item } from "@/lib/types/items";
import { localName, type MapPoint } from "@/lib/types/map";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[locale]/heists/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [locale, result] = await Promise.all([getLocale(), getHeists()]);
  const heist = result.ok ? result.data.find((h) => h.slug === slug) : undefined;
  if (!heist) return {};
  return { title: localized(heist, locale).name };
}

/** Objeto del catálogo en pequeño: foto, nombre, rareza y precio de venta. */
function ItemCard({ id, items, locale, upTo }: { id: string; items: Map<string, Item>; locale: string; upTo?: (v: number) => string }) {
  const item = items.get(id);
  const style = item?.rarity ? RARITY_STYLE[item.rarity] : NO_RARITY;
  const name = item ? localName(item, locale) : id;
  const body = (
    <>
      <div className="relative grid aspect-square place-items-center">
        <div aria-hidden className={cn("absolute inset-[22%] rounded-full opacity-25 blur-xl", style.dot)} />
        <GameImage src={item?.image_url ?? null} alt="" className="relative size-[70%] transition-transform duration-300 group-hover:scale-110" />
      </div>
      <p className="line-clamp-2 min-h-[2lh] text-center text-xs leading-tight">{name}</p>
      {upTo && item?.fence_max ? <p className="text-center font-mono text-[11px] text-muted-foreground">{upTo(item.fence_max)}</p> : null}
    </>
  );
  const cls = cn("group flex h-full flex-col gap-1.5 border border-b-2 bg-black/25 p-2 pb-2.5", style.border);
  return (
    <li>
      {item ? (
        <Link href={`/items/${item.slug}`} title={name} className={cn(cls, "transition-colors hover:bg-black/45")}>
          {body}
        </Link>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}

async function HeistDetail({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [t, th, tm, format, locale, heists, map, catalogue] = await Promise.all([
    getTranslations("Heists.detail"),
    getTranslations("Heists"),
    getTranslations("Map"),
    getFormatter(),
    getLocale(),
    getHeists(),
    getMapData(),
    getItems(),
  ]);
  if (!heists.ok) return <LoadError />;
  const ranked = [...heists.data].sort((a, b) => (b.loot_max ?? 0) - (a.loot_max ?? 0));
  const index = ranked.findIndex((h) => h.slug === slug);
  if (index < 0) notFound();
  const heist = ranked[index];
  const prev = ranked[index - 1];
  const next = ranked[index + 1];

  const es = locale === "es";
  const { name } = localized(heist, locale);
  const tier = heistTier(heist);
  const poi = map.ok ? map.data.pois.find((p) => p.heist_slug === slug) : undefined;
  const points = map.ok ? map.data.points.filter((p) => p.heist_slug === slug) : [];
  const items = new Map((catalogue.ok ? catalogue.data : []).map((i) => [i.game_id, i]));
  const money = (v: number) => tm("money", { value: format.number(v) });
  const upTo = (v: number) => t("upTo", { value: format.number(v) });
  const district = (() => {
    const s = DISTRICT_STYLE[heist.district as DistrictKey];
    return s ? tm(`districts.${s.msg}` as never) : heist.district;
  })();
  const description = poi ? (es ? (poi.description_es ?? poi.description_en) : poi.description_en) : null;
  const job = poi ? (es ? (poi.special_job_es ?? poi.special_job_en) : poi.special_job_en) : null;
  const notes = es ? (heist.notes_es ?? heist.notes_en) : heist.notes_en;
  const byClass = [...points.reduce((m, p) => m.set(p.cls, [...(m.get(p.cls) ?? []), p]), new Map<string, MapPoint[]>())].sort(
    (a, b) => b[1].length - a[1].length,
  );
  const keys = poi?.keys ?? [];
  const guide = heistGuide(points, poi);
  const photo = HEIST_PHOTOS[slug];
  const numberOf = (point: string) => {
    const i = guide.findIndex((g) => g.name_en === point);
    return i < 0 ? null : i + 1;
  };
  const groupName = (g: Pick<GuideGroup, "name_en" | "name_es">) => (es ? g.name_es : g.name_en);
  const onPhoto = new Set(photo ? photo.main.markers.map((m) => m.point) : []);
  const opened = guide.filter((g) => g.keys.length > 0 || g.miniDrills > 0 || g.usb > 0);
  const posterLoot = [...new Set([...(poi?.loot ?? []), ...points.flatMap((p) => p.loot.map((l) => l.item))])]
    .map((id) => (id ? items.get(id) : undefined))
    .filter((i): i is Item => !!i && !!i.image_url && !i.game_id.startsWith("money"))
    .sort((a, b) => (b.fence_max ?? 0) - (a.fence_max ?? 0))
    .slice(0, 3)
    .map((i) => ({ key: i.game_id, img: i.image_url, name: localName(i, locale), value: i.fence_max ? upTo(i.fence_max) : null }));
  const sectionTitle = "font-display text-3xl leading-none font-extrabold tracking-tight uppercase md:text-4xl";

  return (
    <article>
      {/* Cabecera: nombre, cifras y plano del edificio */}
      <header className="relative isolate overflow-hidden border-b">
        <div aria-hidden className="absolute -top-48 -left-40 -z-10 size-[44rem] rounded-full bg-primary/[0.06] blur-3xl" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-8 pb-12 md:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:gap-14 lg:pb-16">
          <div className="flex flex-col">
            <Link href="/heists" className="inline-flex w-fit items-center gap-1.5 font-mono text-xs tracking-widest text-muted-foreground uppercase hover:text-primary">
              <ArrowLeftIcon className="size-3.5" aria-hidden />
              {t("back")}
            </Link>
            <p className="eyebrow mt-10 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{th("board.rank", { rank: index + 1, total: ranked.length })}</span>
              <span aria-hidden className="text-border">/</span>
              <span className={TIER_STYLE[tier].text}>{th(`tiers.${tier}`)}</span>
            </p>
            <h1 className="mt-4 font-display text-5xl leading-[0.9] font-extrabold tracking-tight uppercase md:text-7xl">{name}</h1>
            <p className="mt-4 flex items-center gap-2 font-mono text-xs tracking-widest text-muted-foreground uppercase">
              {poi && <KindIcon kind={poi.kind} className="size-4 text-primary" aria-hidden />}
              {district}
            </p>
            {description && <p className="voice mt-6 max-w-xl text-2xl leading-snug text-foreground/80 md:text-[1.7rem]">{description}</p>}

            <dl className="mt-auto grid grid-cols-2 gap-x-6 gap-y-6 border-t pt-6 sm:grid-cols-3 max-lg:mt-10">
              <div className="col-span-2 sm:col-span-3">
                <dt className="eyebrow">{t("lootRange")}</dt>
                <dd className="mt-2 font-mono text-3xl tracking-tight whitespace-nowrap tabular-nums md:text-4xl">
                  {heist.loot_max === null ? (
                    <PendingValue />
                  ) : (
                    <>
                      {heist.loot_min !== null && heist.loot_min !== heist.loot_max && (
                        <span className="text-foreground/55">{format.number(heist.loot_min)} – </span>
                      )}
                      <span className="text-primary">{money(heist.loot_max)}</span>
                    </>
                  )}
                </dd>
              </div>
              <div>
                <dt className="eyebrow">{t("time")}</dt>
                <dd className="mt-2 font-mono text-2xl">{heist.time_seconds === null ? <PendingValue /> : <Duration seconds={heist.time_seconds} />}</dd>
              </div>
              <div>
                <dt className="eyebrow">{t("points")}</dt>
                <dd className="mt-2 font-mono text-2xl">{points.length > 0 ? t("pointsValue", { count: points.length }) : <PendingValue />}</dd>
              </div>
              {job && (
                <div className="col-span-2 sm:col-span-1">
                  <dt className="eyebrow">{t("special")}</dt>
                  <dd className="voice mt-2 text-2xl text-primary">{job}</dd>
                </div>
              )}
            </dl>
          </div>

          {photo ? (
            <HeistPhotoFigure
              photo={photo}
              alt={t("photoAlt", { name })}
              numberOf={numberOf}
              labelOf={(point) => {
                const g = guide.find((x) => x.name_en === point);
                return g ? groupName(g) : point;
              }}
              caption={[photo.place ? t(`photoPlace.${photo.place}`) : null, t(`photoCredit.${photo.credit}`)].filter(Boolean).join(" · ")}
            />
          ) : (
            posterLoot.length > 0 ? (
              <HeistPoster
                loot={posterLoot}
                watermark={poi ? <KindIcon kind={poi.kind} strokeWidth={1} aria-hidden /> : null}
                eyebrow={t("posterEyebrow")}
                caption={t("posterNote")}
              />
            ) : points.length > 0 && (
            <figure className="flex flex-col gap-3 self-start">
              <div className="border shadow-[0_30px_80px_-40px_rgb(0_0_0/0.9)]">
                <HeistFloorPlan points={points} label={t("planLabel", { name })} />
              </div>
              <figcaption className="flex flex-col gap-3">
                <ul className="flex flex-wrap gap-x-4 gap-y-2">
                  {byClass.map(([cls, pts]) => (
                    <li key={cls} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <ClassIcon cls={cls} className="size-3.5" style={{ color: layerOfClass.get(cls)?.color }} aria-hidden />
                      {tm(`classes.${cls}` as never)}
                      <span className="font-mono text-foreground">{pts.length}</span>
                    </li>
                  ))}
                </ul>
                <p className="font-mono text-[11px] text-muted-foreground/80">{t("planNote")}</p>
              </figcaption>
            </figure>
            )
          )}
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-20 px-4 py-14 md:py-20">
        {notes && (
          <aside className="-mb-6 flex gap-3 border border-l-2 border-l-hazard bg-hazard/5 px-5 py-4 text-sm">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-hazard" aria-hidden />
            <p>
              <span className="mr-2 font-mono text-xs tracking-widest text-hazard uppercase">{t("heads")}</span>
              {notes}
            </p>
          </aside>
        )}

        {/* 01 · Cómo sacar el máximo */}
        {guide.length > 0 && (
          <section aria-labelledby="max" className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-14">
            <div className="flex flex-col gap-4">
              <p className="eyebrow">01</p>
              <h2 id="max" className={sectionTitle}>
                {t("maxTitle")}
              </h2>
              <p className="text-sm text-muted-foreground">{t("maxIntro")}</p>
              {(onPhoto.size > 0 || opened.length > 0) && <p className="text-xs text-primary">{t("photoNumbers")}</p>}
            </div>
            <div className="flex flex-col gap-12">
              {opened.length > 0 && (
                <div>
                  <h3 className="eyebrow text-foreground">{t("opensTitle")}</h3>
                  <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                    {opened.map((g) => {
                      const i = guide.indexOf(g);
                      const tools = [
                        ...g.keys.map((k) => ({ key: k.name_en, img: items.get(k.item)?.image_url ?? null, label: es ? k.name_es : k.name_en, n: 0 })),
                        ...(g.miniDrills > 0 ? [{ key: "mini", img: items.get("mini_drill_1")?.image_url ?? null, label: tm("needMiniDrills", { count: g.miniDrills }), n: g.miniDrills }] : []),
                        ...(g.usb > 0 ? [{ key: "usb", img: items.get("usb_1_cumulative")?.image_url ?? null, label: tm("needUsb", { count: g.usb }), n: g.usb }] : []),
                      ];
                      return (
                        <li key={g.key} className="flex flex-col border bg-card/30">
                          <div className="relative">
                            {photo?.closeups[g.name_en] ? (
                              <CloseupPhoto file={photo.closeups[g.name_en]} alt={groupName(g)} className="aspect-[16/10]" />
                            ) : (
                              <div className="relative grid aspect-[16/10] place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_center,oklch(0.8_0.15_78/0.14),transparent_65%)]">
                                <ClassIcon
                                  cls={g.cls}
                                  aria-hidden
                                  className="absolute -right-6 -bottom-8 size-48 text-white/[0.04]"
                                  strokeWidth={1}
                                />
                                <div className="relative flex items-center gap-3 px-6">
                                  {tools.map((tool, ti) => (
                                    <div key={tool.key} className="flex items-center gap-3">
                                      {ti > 0 && <span className="font-mono text-2xl text-primary/70">{tool.n > 0 ? "+" : "·"}</span>}
                                      <span className="relative">
                                        <GameImage
                                          src={tool.img}
                                          alt=""
                                          className={cn("drop-shadow-[0_12px_24px_rgb(0_0_0/0.6)]", ti === 0 ? "size-28 md:size-32" : "size-20 md:size-24")}
                                          fallback={<KeyRoundIcon className="size-14 text-primary" aria-hidden />}
                                        />
                                        {tool.n > 0 && (
                                          <span className="absolute right-0 bottom-1 bg-primary px-1.5 font-mono text-sm font-bold text-primary-foreground">×{tool.n}</span>
                                        )}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            <span className="absolute top-3 left-3 grid size-8 place-items-center rounded-full bg-primary font-mono text-sm font-bold text-primary-foreground shadow-lg">
                              {i + 1}
                            </span>
                          </div>
                          <div className="flex flex-1 flex-col gap-4 p-4 md:p-5">
                            <p className="flex items-baseline justify-between gap-3">
                              <span className="font-display text-2xl leading-none font-extrabold uppercase">{groupName(g)}</span>
                              <span className="font-mono text-lg text-primary">×{g.count}</span>
                            </p>
                            <div className="mt-auto border-t pt-4">
                              <p className="eyebrow">{t("colNeed")}</p>
                              <ul className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-3">
                                {tools.map((tool, ti) => (
                                  <li key={tool.key} className="flex items-center gap-2">
                                    {ti > 0 && tool.n > 0 && <span className="font-mono text-lg text-muted-foreground">+</span>}
                                    <span className="flex items-center gap-2.5 border bg-black/30 py-1.5 pr-3 pl-1.5">
                                      <span className="relative grid size-12 place-items-center">
                                        <span aria-hidden className="absolute inset-2 rounded-full bg-primary/20 blur-lg" />
                                        <GameImage src={tool.img} alt="" className="relative size-11" fallback={<KeyRoundIcon className="size-6 text-primary" aria-hidden />} />
                                        {tool.n > 0 && (
                                          <span className="absolute -right-1.5 -bottom-1 bg-primary px-1 font-mono text-[11px] font-bold text-primary-foreground">×{tool.n}</span>
                                        )}
                                      </span>
                                      <span className="max-w-[11rem] text-xs leading-tight">{tool.label}</span>
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              <div>
              {opened.length > 0 && <h3 className="eyebrow mb-4 text-foreground">{t("allTitle")}</h3>}
              <div className="hidden grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] gap-6 border-b pb-3 md:grid">
                <span />
                <span className="eyebrow">{t("colWhat")}</span>
                <span className="eyebrow">{t("colDrops")}</span>
                <span className="eyebrow">{t("colNeed")}</span>
              </div>
              <ol>
                {guide.map((g, i) => {
                  const color = layerOfClass.get(g.cls)?.color;
                  const marked = onPhoto.has(g.name_en) || opened.includes(g);
                  return (
                    <li key={g.key} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 border-b py-5 md:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] md:gap-x-6">
                      <span
                        className={cn(
                          "grid size-8 place-items-center rounded-full font-mono text-sm font-bold",
                          marked ? "bg-primary text-primary-foreground" : "border text-muted-foreground",
                        )}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2">
                          <ClassIcon cls={g.cls} className="size-4 shrink-0" style={{ color }} aria-hidden />
                          <span className="font-semibold">{groupName(g)}</span>
                          <span className="font-mono text-sm text-primary">×{g.count}</span>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {tm(`classes.${g.cls}` as never)}
                          {g.steps && <> · {tm("steps", { steps: g.steps.min === g.steps.max ? g.steps.min : `${g.steps.min}–${g.steps.max}` })}</>}
                        </p>
                      </div>
                      <div className="col-start-2 min-w-0 md:col-start-auto">
                        {g.drops.length > 0 ? (
                          <ul className="flex flex-wrap gap-2">
                            {g.drops.map((d) => {
                              const it = d.item ? items.get(d.item) : undefined;
                              const cash = (d.item ?? "").startsWith("cash");
                              const qty = cash
                                ? d.min === d.max
                                  ? money(d.max)
                                  : `${format.number(d.min)}–${money(d.max)}`
                                : d.min === d.max
                                  ? `×${d.max}`
                                  : `×${d.min}–${d.max}`;
                              const label = it ? localName(it, locale) : (es ? (d.name_es ?? d.name_en) : d.name_en);
                              const style = it?.rarity ? RARITY_STYLE[it.rarity] : NO_RARITY;
                              return (
                                <li key={d.item ?? d.name_en} className={cn("flex items-center gap-2 border border-b-2 bg-black/25 py-1 pr-2.5 pl-1", style.border)}>
                                  <GameImage src={it?.image_url ?? null} alt="" className="size-8" />
                                  <span className="flex flex-col leading-tight">
                                    <span className="text-xs">{label}</span>
                                    <span className="font-mono text-[11px] text-muted-foreground">{qty}</span>
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        ) : g.random ? (
                          <p className="text-sm text-foreground/80">{t("siteLoot")}</p>
                        ) : (
                          <p className="text-sm text-muted-foreground">—</p>
                        )}
                      </div>
                      <div className="col-start-2 flex min-w-0 flex-wrap items-start gap-2 md:col-start-auto">
                        {g.keys.length === 0 && g.miniDrills === 0 && g.usb === 0 && g.maybeBehind.length > 0 ? (
                          <>
                            <span className="w-full text-xs text-muted-foreground">{t("maybeBehind")}</span>
                            {g.maybeBehind.map((k) => (
                              <span key={k.name_en} className="inline-flex items-center gap-1.5 border border-dashed border-primary/40 py-0.5 pr-2 pl-0.5 text-xs text-foreground/80">
                                <GameImage src={items.get(k.item)?.image_url ?? null} alt="" className="size-6" fallback={<KeyRoundIcon className="size-4 text-primary" aria-hidden />} />
                                {es ? k.name_es : k.name_en}
                              </span>
                            ))}
                          </>
                        ) : g.keys.length === 0 && g.miniDrills === 0 && g.usb === 0 ? (
                          <span className="text-sm text-ok">{t("nothing")}</span>
                        ) : (
                          <>
                            {g.keys.map((k) => {
                              const it = items.get(k.item);
                              return (
                                <span key={k.name_en} className="inline-flex items-center gap-1.5 border border-primary/40 bg-primary/5 py-0.5 pr-2 pl-0.5 text-xs">
                                  <GameImage src={it?.image_url ?? null} alt="" className="size-6" fallback={<KeyRoundIcon className="size-4 text-primary" aria-hidden />} />
                                  {es ? k.name_es : k.name_en}
                                </span>
                              );
                            })}
                            {g.miniDrills > 0 && (
                              <span className="border border-primary/40 px-2 py-1 text-xs text-primary">{tm("needMiniDrills", { count: g.miniDrills })}</span>
                            )}
                            {g.usb > 0 && <span className="border border-primary/40 px-2 py-1 text-xs text-primary">{tm("needUsb", { count: g.usb })}</span>}
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
              </div>
            </div>
          </section>
        )}

        {/* 02 · Qué necesitas */}
        <section aria-labelledby="need" className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-14">
          <div className="flex flex-col gap-4">
            <p className="eyebrow">02</p>
            <h2 id="need" className={sectionTitle}>
              {t("needTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">{t("needIntro")}</p>
            <div className="mt-2 border-t pt-4">
              <p className="eyebrow">{t("carry")}</p>
              {heist.gear.length > 0 ? (
                <ul className="mt-3 flex flex-col gap-2">
                  {heist.gear.map((g) => {
                    const Icon = GEAR_ICONS[g];
                    return (
                      <li key={g} className="flex items-center gap-2.5 text-sm">
                        <span className="grid size-8 place-items-center border bg-black/30">
                          <Icon className="size-4 text-primary" aria-hidden />
                        </span>
                        {th(`gearLabels.${g}`)}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 text-sm">{t("carryNothing")}</p>
              )}
            </div>
          </div>

          {keys.length > 0 ? (
            <ol className="flex flex-col">
              {keys.map((k, i) => {
                const note = es ? (k.note_es ?? k.note_en) : k.note_en;
                const keyItem = items.get(k.item);
                const behind = [
                  { n: k.safes, label: tm("behind.safes", { count: k.safes }) },
                  { n: k.cabinets, label: tm("behind.cabinets", { count: k.cabinets }) },
                  { n: k.boxes, label: tm("behind.boxes", { count: k.boxes }) },
                  { n: k.computers, label: tm("behind.computers", { count: k.computers }) },
                ].filter((b) => b.n > 0);
                return (
                  <li key={k.name_en} className="grid gap-6 border-t py-8 first:border-t-0 first:pt-0 md:grid-cols-[9rem_minmax(0,1fr)]">
                    <div className="flex items-start gap-4 md:flex-col">
                      <span className="font-mono text-xs tracking-widest text-muted-foreground uppercase">{t("step", { n: i + 1 })}</span>
                      <div className="relative grid size-24 place-items-center border bg-black/30 md:size-32">
                        <div aria-hidden className="absolute inset-6 rounded-full bg-primary/20 blur-2xl" />
                        <GameImage
                          src={keyItem?.image_url ?? null}
                          alt=""
                          className="relative size-[72%]"
                          fallback={<KeyRoundIcon className="size-10 text-primary" aria-hidden />}
                        />
                      </div>
                    </div>
                    <div className="flex min-w-0 flex-col gap-4">
                      <div>
                        <h3 className="font-display text-2xl leading-tight font-extrabold uppercase md:text-3xl">
                          {keyItem ? (
                            <Link href={`/items/${keyItem.slug}`} className="hover:text-primary">
                              {es ? k.name_es : k.name_en}
                            </Link>
                          ) : es ? (
                            k.name_es
                          ) : (
                            k.name_en
                          )}
                        </h3>
                        <p className="voice mt-1 text-xl text-primary">{tm(`opens.${k.opens}` as never)}</p>
                      </div>
                      {(behind.length > 0 || k.mini_drills > 0 || k.usb > 0) && (
                        <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
                          {behind.length > 0 && (
                            <div>
                              <dt className="eyebrow">{t("behind")}</dt>
                              <dd className="mt-1">{behind.map((b) => b.label).join(" · ")}</dd>
                            </div>
                          )}
                          {(k.mini_drills > 0 || k.usb > 0) && (
                            <div>
                              <dt className="eyebrow">{t("carry")}</dt>
                              <dd className="mt-1 flex flex-wrap gap-2">
                                {k.mini_drills > 0 && <span className="border border-primary/40 px-2 py-0.5 text-primary">{tm("needMiniDrills", { count: k.mini_drills })}</span>}
                                {k.usb > 0 && <span className="border border-primary/40 px-2 py-0.5 text-primary">{tm("needUsb", { count: k.usb })}</span>}
                              </dd>
                            </div>
                          )}
                        </dl>
                      )}
                      {k.inside.length > 0 && (
                        <div>
                          <p className="eyebrow">{t("inside")}</p>
                          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
                            {k.inside.map((id) => (
                              <ItemCard key={id} id={id} items={items} locale={locale} />
                            ))}
                          </ul>
                        </div>
                      )}
                      {note && <p className="max-w-2xl text-sm text-muted-foreground">{note}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="voice self-center text-3xl text-foreground/70">{t("noKeys")}</p>
          )}
        </section>

        {/* 02 · Qué hay dentro */}
        {poi && poi.loot.length > 0 && (
          <section aria-labelledby="inside" className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-14">
            <div className="flex flex-col gap-4">
              <p className="eyebrow">03</p>
              <h2 id="inside" className={sectionTitle}>
                {t("insideTitle")}
              </h2>
              <p className="text-sm text-muted-foreground">{t("insideIntro")}</p>
            </div>
            <div className="flex flex-col gap-10">
              <div>
                <p className="eyebrow">{t("canFind")}</p>
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {poi.loot.map((id) => (
                    <ItemCard key={id} id={id} items={items} locale={locale} upTo={upTo} />
                  ))}
                </ul>
              </div>
              {poi.refills.length > 0 && (
                <div className="border-t pt-6">
                  <p className="eyebrow inline-flex items-center gap-1.5">
                    <RefreshCwIcon className="size-3" aria-hidden />
                    {t("refillsTitle")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{tm("refillsHint")}</p>
                  <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                    {poi.refills.map((r) => {
                      const it = items.get(r.item);
                      return (
                        <li key={r.item} className="flex items-center gap-3 border bg-black/20 px-3 py-2 text-sm">
                          <GameImage src={it?.image_url ?? null} alt="" className="size-9" />
                          <span className="min-w-0 flex-1 truncate">{it ? localName(it, locale) : r.item}</span>
                          <span className="font-mono text-primary">+{r.points}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Navegación */}
        <nav className="grid gap-px border bg-border sm:grid-cols-3">
          {prev ? (
            <Link href={`/heists/${prev.slug}`} className="group flex flex-col gap-1 bg-background p-5 hover:bg-card">
              <span className="eyebrow inline-flex items-center gap-1.5">
                <ArrowLeftIcon className="size-3" aria-hidden />
                {t("prev")}
              </span>
              <span className="font-display text-xl font-extrabold uppercase group-hover:text-primary">{localized(prev, locale).name}</span>
            </Link>
          ) : (
            <span className="bg-background" />
          )}
          <Link
            href={{ pathname: "/map", query: { place: heist.slug } }}
            className="flex items-center justify-center gap-2 bg-background p-5 font-mono text-xs tracking-widest text-primary uppercase hover:bg-card"
          >
            <MapIcon className="size-4" aria-hidden />
            {t("onMap")}
          </Link>
          {next ? (
            <Link href={`/heists/${next.slug}`} className="group flex flex-col items-end gap-1 bg-background p-5 text-right hover:bg-card">
              <span className="eyebrow inline-flex items-center gap-1.5">
                {t("next")}
                <ArrowRightIcon className="size-3" aria-hidden />
              </span>
              <span className="font-display text-xl font-extrabold uppercase group-hover:text-primary">{localized(next, locale).name}</span>
            </Link>
          ) : (
            <span className="bg-background" />
          )}
        </nav>

        <SourcesNote>
          <p>{tm.rich("source", { wiki: (c) => <ExternalLink href="https://robrunwiki.com/en/map/">{c}</ExternalLink> })}</p>
          <p>{th("sources")}</p>
        </SourcesNote>
      </div>
    </article>
  );
}

export default function HeistPage({ params }: Props) {
  return (
    <Suspense fallback={<SkeletonBlock className="h-[40rem] w-full" />}>
      <HeistDetail params={params} />
    </Suspense>
  );
}

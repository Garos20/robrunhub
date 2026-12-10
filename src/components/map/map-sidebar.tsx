"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { EyeIcon, EyeOffIcon, SearchIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { GameImage } from "@/components/game/game-image";
import { Input } from "@/components/ui/input";
import { LAYERS, SECTIONS } from "@/lib/map-layout";
import { normalize } from "@/lib/text";
import { localName, type MapData, type MapItem } from "@/lib/types/map";
import { cn } from "@/lib/utils";
import { ClassIcon, KindIcon } from "./loot-style";
import type { Selection } from "./looty-bay-map";

/** Panel lateral del mapa: vista 2D/3D, buscador y capas que se encienden y apagan. */
export function MapSidebar({
  open,
  onClose,
  data,
  items,
  layersOn,
  setLayersOn,
  itemFilter,
  setItemFilter,
  onPick,
  is3d,
  onToggle3d,
}: {
  open: boolean;
  onClose: () => void;
  data: MapData;
  items: MapItem[];
  layersOn: Set<string>;
  setLayersOn: Dispatch<SetStateAction<Set<string>>>;
  itemFilter: string | null;
  setItemFilter: (id: string | null) => void;
  onPick: (s: Selection) => void;
  is3d: boolean;
  onToggle3d: () => void;
}) {
  const t = useTranslations("Map");
  const locale = useLocale();
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const l of LAYERS) {
      const n =
        data.pois.filter((p) => l.kinds?.includes(p.kind)).length +
        data.points.filter((p) => l.classes?.includes(p.cls)).length;
      c.set(l.key, n);
    }
    return c;
  }, [data]);

  // Objetos que salen en algún punto del mapa (para buscarlos)
  const findable = useMemo(() => {
    const n = new Map<string, number>();
    for (const p of data.points) for (const l of p.loot) if (l.item) n.set(l.item, (n.get(l.item) ?? 0) + 1);
    // También los que la wiki da como «se puede encontrar» en un lugar, aunque no haya punto exacto
    for (const p of data.pois) for (const id of p.loot) if (!n.has(id)) n.set(id, 0);
    return items.filter((i) => n.has(i.game_id)).map((i) => ({ item: i, points: n.get(i.game_id)! }));
  }, [data.points, data.pois, items]);

  const q = normalize(query.trim());
  const placeResults = q
    ? data.pois
        .filter((p) => p.kind !== "car_terminal" && p.kind !== "fuse_box")
        .filter((p) => normalize(p.name_es).includes(q) || normalize(p.name_en).includes(q))
        .slice(0, 8)
    : [];
  const itemResults = q
    ? findable
        .filter(({ item }) => normalize(item.name_en).includes(q) || (item.name_es && normalize(item.name_es).includes(q)))
        .slice(0, 8)
    : [];

  const allOn = layersOn.size === LAYERS.length;

  return (
    <aside
      aria-label={t("layersTitle")}
      className={cn(
        "flex flex-col gap-4 overflow-y-auto border-r bg-[oklch(0.11_0.004_250)] p-4",
        "lg:h-[min(calc(100dvh-9rem),58rem)]",
        // Móvil: se abre encima del mapa
        open ? "max-lg:absolute max-lg:inset-0 max-lg:z-30" : "max-lg:hidden",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-black tracking-wide uppercase">{t("sidebarTitle")}</h2>
        <button
          type="button"
          onClick={onClose}
          className="grid size-8 place-items-center border text-muted-foreground hover:text-primary lg:hidden"
        >
          <XIcon className="size-4" aria-hidden />
          <span className="sr-only">{t("close")}</span>
        </button>
      </div>

      <div role="group" aria-label={t("viewLabel")} className="grid grid-cols-2 border">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={is3d === v}
            onClick={() => is3d !== v && onToggle3d()}
            className={cn(
              "py-2 font-heading text-sm font-bold tracking-wider transition-colors",
              is3d === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {v ? "3D" : "2D"}
          </button>
        ))}
      </div>

      {/* Buscador: lugares y objetos */}
      <div className="flex flex-col gap-2">
        <label className="relative">
          <span className="sr-only">{t("search")}</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            className="h-9 pl-9"
          />
        </label>
        {q && placeResults.length + itemResults.length === 0 && (
          <p className="text-xs text-muted-foreground">{t("noResults")}</p>
        )}
        {placeResults.length > 0 && (
          <ul className="flex flex-col">
            {placeResults.map((p) => {
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick({ type: "poi", id: p.id });
                      setQuery("");
                    }}
                    className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:bg-muted/40"
                  >
                    <KindIcon kind={p.kind} className="size-4 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{localName(p, locale)}</span>
                    <span className="text-[10px] text-muted-foreground">{p.district}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {itemResults.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="hud-label">{t("itemsFound")}</p>
            <ul className="flex flex-col">
              {itemResults.map(({ item, points }) => (
                <li key={item.game_id}>
                  <button
                    type="button"
                    onClick={() => {
                      setItemFilter(item.game_id);
                      setQuery("");
                    }}
                    className={cn(
                      "flex w-full items-center gap-2 px-2 py-1 text-left text-sm hover:bg-muted/40",
                      itemFilter === item.game_id && "text-primary",
                    )}
                  >
                    <GameImage src={item.image_url} alt="" className="size-7 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{localName(item, locale)}</span>
                    {points > 0 && <span className="font-mono text-[10px] text-muted-foreground">{points}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setLayersOn(new Set(LAYERS.map((l) => l.key)))}
          disabled={allOn}
          className="flex items-center justify-center gap-1.5 border py-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"
        >
          <EyeIcon className="size-3.5" aria-hidden />
          {t("showAll")}
        </button>
        <button
          type="button"
          onClick={() => setLayersOn(new Set())}
          disabled={layersOn.size === 0}
          className="flex items-center justify-center gap-1.5 border py-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"
        >
          <EyeOffIcon className="size-3.5" aria-hidden />
          {t("hideAll")}
        </button>
      </div>

      {/* Capas por apartado */}
      {SECTIONS.map((section) => {
        const layers = LAYERS.filter((l) => l.section === section && (counts.get(l.key) ?? 0) > 0);
        if (layers.length === 0) return null;
        const sectionOn = layers.every((l) => layersOn.has(l.key));
        return (
          <section key={section} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-bold tracking-wide uppercase">{t(`sections.${section}` as never)}</h3>
              <button
                type="button"
                onClick={() =>
                  setLayersOn((cur) => {
                    const next = new Set(cur);
                    for (const l of layers) {
                      if (sectionOn) next.delete(l.key);
                      else next.add(l.key);
                    }
                    return next;
                  })
                }
                className="text-muted-foreground hover:text-primary"
                title={t(sectionOn ? "hideSection" : "showSection")}
              >
                {sectionOn ? <EyeIcon className="size-3.5" aria-hidden /> : <EyeOffIcon className="size-3.5" aria-hidden />}
                <span className="sr-only">{t(sectionOn ? "hideSection" : "showSection")}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 gap-0.5">
              {layers.map((l) => {
                const on = layersOn.has(l.key);
                return (
                  <button
                    key={l.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setLayersOn((cur) => {
                        const next = new Set(cur);
                        if (on) next.delete(l.key);
                        else next.add(l.key);
                        return next;
                      })
                    }
                    className={cn(
                      "flex items-center gap-2 px-1.5 py-1 text-left text-sm transition-colors hover:bg-muted/30",
                      !on && "opacity-40",
                    )}
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border-2" style={{ borderColor: l.color }}>
                      {l.kinds ? (
                        <KindIcon kind={l.kinds[0]} className="size-3.5" aria-hidden />
                      ) : (
                        <ClassIcon cls={l.classes![0]} className="size-3.5" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{t(`layers.${l.key}` as never)}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{counts.get(l.key)}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </aside>
  );
}

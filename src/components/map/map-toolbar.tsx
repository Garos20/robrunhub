"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { SearchIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { GameImage } from "@/components/game/game-image";
import { Input } from "@/components/ui/input";
import { FILTERS } from "@/lib/map-layout";
import { normalize } from "@/lib/text";
import { localName, type MapData, type MapItem } from "@/lib/types/map";
import { cn } from "@/lib/utils";
import { ClassIcon, KindIcon } from "./loot-style";
import type { Selection } from "./looty-bay-map";

/** Barra de encima del mapa: buscador de lugares y objetos y filtros de un toque. */
export function MapToolbar({
  data,
  items,
  filtersOn,
  setFiltersOn,
  setItemFilter,
  onPick,
}: {
  data: MapData;
  items: MapItem[];
  filtersOn: Set<string>;
  setFiltersOn: Dispatch<SetStateAction<Set<string>>>;
  setItemFilter: (id: string | null) => void;
  onPick: (s: Selection) => void;
}) {
  const t = useTranslations("Map");
  const locale = useLocale();
  const [query, setQuery] = useState("");

  // Objetos que salen en algún punto o lugar del mapa
  const findable = useMemo(() => {
    const n = new Map<string, number>();
    for (const p of data.points) for (const l of p.loot) if (l.item) n.set(l.item, (n.get(l.item) ?? 0) + 1);
    for (const p of data.pois) for (const id of p.loot) if (!n.has(id)) n.set(id, 0);
    return items.filter((i) => n.has(i.game_id)).map((i) => ({ item: i, points: n.get(i.game_id)! }));
  }, [data, items]);

  const q = normalize(query.trim());
  const places = q
    ? data.pois
        .filter((p) => p.kind !== "car_terminal" && p.kind !== "fuse_box")
        .filter((p) => normalize(p.name_es).includes(q) || normalize(p.name_en).includes(q))
        .slice(0, 6)
    : [];
  const found = q
    ? findable
        .filter(({ item }) => normalize(item.name_en).includes(q) || (item.name_es && normalize(item.name_es).includes(q)))
        .slice(0, 6)
    : [];

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <div className="relative lg:w-72">
        <label>
          <span className="sr-only">{t("search")}</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="text"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder={t("search")}
            className="h-10 pr-9 pl-9"
          />
        </label>
        {q && (
          <div className="absolute inset-x-0 top-full z-50 mt-1 flex max-h-80 flex-col gap-2 overflow-y-auto border bg-popover p-2 shadow-xl">
            {places.length + found.length === 0 && <p className="px-2 py-1 text-sm text-muted-foreground">{t("noResults")}</p>}
            {places.length > 0 && (
              <ul>
                {places.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onPick({ type: "poi", id: p.id });
                        setQuery("");
                      }}
                      className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:bg-muted/50"
                    >
                      <KindIcon kind={p.kind} className="size-4 shrink-0 text-primary" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{localName(p, locale)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {found.length > 0 && (
              <div>
                <p className="hud-label px-2 pb-1">{t("itemsFound")}</p>
                <ul>
                  {found.map(({ item, points }) => (
                    <li key={item.game_id}>
                      <button
                        type="button"
                        onClick={() => {
                          setItemFilter(item.game_id);
                          setQuery("");
                        }}
                        className="flex w-full items-center gap-2 px-2 py-1 text-left text-sm hover:bg-muted/50"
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
        )}
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-primary"
          >
            <XIcon className="size-4" aria-hidden />
            <span className="sr-only">{t("close")}</span>
          </button>
        )}
      </div>

      {/* Filtros: un toque enciende o apaga cada tipo de lugar */}
      <div role="group" aria-label={t("filtersLabel")} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
        {FILTERS.map((f) => {
          const on = filtersOn.has(f.key);
          return (
            <button
              key={f.key}
              type="button"
              aria-pressed={on}
              onClick={() =>
                setFiltersOn((cur) => {
                  const next = new Set(cur);
                  if (on) next.delete(f.key);
                  else next.add(f.key);
                  return next;
                })
              }
              className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 border px-3 text-sm whitespace-nowrap transition-colors",
                on ? "border-primary/60 bg-primary/15 text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.kinds ? (
                <KindIcon kind={f.icon ?? f.kinds[0]} className="size-4" aria-hidden />
              ) : (
                <ClassIcon cls={f.classes![0]} className="size-4" aria-hidden />
              )}
              {t(`filters.${f.key}` as never)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

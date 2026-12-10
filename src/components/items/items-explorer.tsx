"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { AuthorityStep, Item, ItemUses } from "@/lib/types/items";
import type { LootGroup, MapBuilding, MapLoot } from "@/lib/types/map";
import { ItemsBrowser } from "./items-browser";
import { LootMap } from "./loot-map";

/** Página de objetos: primero el mapa del botín y debajo el catálogo (el mapa puede filtrarlo). */
export function ItemsExplorer({
  items,
  uses,
  authority,
  groups,
  loot,
  buildings,
}: {
  items: Item[];
  uses: ItemUses;
  authority: AuthorityStep[];
  groups: LootGroup[];
  loot: MapLoot[];
  buildings: MapBuilding[];
}) {
  const t = useTranslations("Items.map");
  const [lootKey, setLootKey] = useState<string | null>(null);
  const lootGroup = groups.find((g) => g.key === lootKey) ?? null;

  return (
    <>
      {loot.length > 0 && (
        <LootMap
          groups={groups}
          loot={loot}
          buildings={buildings}
          items={items}
          onShowItems={(key) => {
            setLootKey(key);
            document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      )}
      <section id="catalog" aria-labelledby="catalog-title" className="flex scroll-mt-24 flex-col gap-4">
        <h2 id="catalog-title" className="flex items-center gap-3 font-heading text-2xl font-bold uppercase">
          <span aria-hidden className="hazard h-4 w-8" />
          {t("catalogTitle")}
        </h2>
        <ItemsBrowser
          items={items}
          uses={uses}
          authority={authority}
          lootGroup={lootGroup}
          onClearLoot={() => setLootKey(null)}
        />
      </section>
    </>
  );
}

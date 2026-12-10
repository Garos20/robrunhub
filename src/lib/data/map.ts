import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Result } from "@/lib/types/game";
import type { LootGroup, MapLoot } from "@/lib/types/map";

/** Tipos de botín y puntos de botín por distrito y edificio. */
export async function getLootMap(): Promise<Result<{ groups: LootGroup[]; loot: MapLoot[] }>> {
  "use cache";
  cacheTag("items");
  try {
    const db = createPublicClient();
    const [groups, loot] = await Promise.all([
      db.from("loot_groups").select("key, name_en, name_es, sort, item_prefixes, item_category").order("sort"),
      db.from("map_loot").select("district, heist_slug, loot_group, points").limit(5000),
    ]);
    if (groups.error) throw groups.error;
    if (loot.error) throw loot.error;
    cacheLife("hours");
    return { ok: true, data: { groups: (groups.data ?? []) as LootGroup[], loot: (loot.data ?? []) as MapLoot[] } };
  } catch {
    cacheLife({ stale: 30, revalidate: 30, expire: 120 });
    return { ok: false };
  }
}

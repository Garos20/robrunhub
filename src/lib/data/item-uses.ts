import { getHeists } from "@/lib/data/game";
import type { Result } from "@/lib/types/game";
import { ITEM_GEAR, type ItemUses } from "@/lib/types/items";

/** Robos en los que se usa cada llave o herramienta (según el equipo de cada robo). */
export async function getItemUses(): Promise<Result<ItemUses>> {
  const heists = await getHeists();
  if (!heists.ok) return heists;
  const uses: ItemUses = {};
  for (const [gameId, gear] of Object.entries(ITEM_GEAR)) {
    uses[gameId] = heists.data
      .filter((h) => (h.gear as string[]).includes(gear))
      .map((h) => ({ slug: h.slug, name_en: h.name_en, name_es: h.name_es, district: h.district }));
  }
  return { ok: true, data: uses };
}

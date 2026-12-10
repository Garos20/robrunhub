import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Result } from "@/lib/types/game";
import type { AuthorityStep, Item, ItemWithWeapon } from "@/lib/types/items";

const ERROR_LIFE = { stale: 30, revalidate: 30, expire: 120 };
const COLUMNS =
  "id, game_id, slug, name_en, name_es, category, rarity, fence_min, fence_max, image_url, source_url, weapon_id, weapon_mark, level, description_en, description_es";

export async function getItems(): Promise<Result<Item[]>> {
  "use cache";
  cacheTag("items");
  try {
    const { data, error } = await createPublicClient().from("items").select(COLUMNS).order("name_en").limit(2000);
    if (error) throw error;
    cacheLife("hours");
    return { ok: true, data: (data ?? []) as Item[] };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

export async function getItem(slug: string): Promise<Result<ItemWithWeapon | null>> {
  "use cache";
  cacheTag("items");
  try {
    const { data, error } = await createPublicClient()
      .from("items")
      .select(`${COLUMNS}, weapon:weapons(slug, name_en)`)
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    cacheLife("hours");
    return { ok: true, data: (data as unknown as ItemWithWeapon | null) ?? null };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

/** Objetos que son versiones de un arma (para mostrar su venta al perista). */
export async function getWeaponItems(weaponId: string): Promise<Result<Item[]>> {
  "use cache";
  cacheTag("items");
  try {
    const { data, error } = await createPublicClient()
      .from("items")
      .select(COLUMNS)
      .eq("weapon_id", weaponId)
      .order("weapon_mark");
    if (error) throw error;
    cacheLife("hours");
    return { ok: true, data: (data ?? []) as Item[] };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

/** Escalera de autoridad, del primer escalón al último. */
export async function getAuthoritySteps(): Promise<Result<AuthorityStep[]>> {
  "use cache";
  cacheTag("items");
  try {
    const { data, error } = await createPublicClient()
      .from("authority_steps")
      .select("years, tattoo_id, mask_name_en, mask_name_es, mask_rarity, mask_image, unlocks")
      .order("years");
    if (error) throw error;
    cacheLife("hours");
    return { ok: true, data: (data ?? []) as AuthorityStep[] };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

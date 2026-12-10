import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Result } from "@/lib/types/game";
import type { MapData, MapPoi, MapPoint } from "@/lib/types/map";

/** Todos los puntos de botín y lugares de interés del mapa. */
export async function getMapData(): Promise<Result<MapData>> {
  "use cache";
  cacheTag("items");
  try {
    const db = createPublicClient();
    const [points, pois] = await Promise.all([
      db.from("map_points").select("id, cls, x, y, name_en, name_es, district, heist_slug, loot").order("id").limit(5000),
      db
        .from("map_pois")
        .select(
          "id, kind, layer, district, x, y, name_en, name_es, description_en, description_es, special_job_en, special_job_es, heist_slug, confirmed, loot, refills, keys, activities",
        )
        .order("id"),
    ]);
    if (points.error) throw points.error;
    if (pois.error) throw pois.error;
    // Solo lo que usa la web de cada entrada de botín
    const slim = (points.data ?? []).map((p) => ({
      ...p,
      loot: (p.loot as MapPoint["loot"]).map(({ item, name_en, name_es, min, max, steps_min, steps_max }) => ({
        item,
        name_en,
        name_es,
        min,
        max,
        steps_min,
        steps_max,
      })),
    })) as MapPoint[];
    cacheLife("hours");
    return { ok: true, data: { points: slim, pois: (pois.data ?? []) as MapPoi[] } };
  } catch {
    cacheLife({ stale: 30, revalidate: 30, expire: 120 });
    return { ok: false };
  }
}

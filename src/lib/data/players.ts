import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Result } from "@/lib/types/game";
import { PLAYER_RANGES, type PlayerSeries } from "@/lib/types/players";

/** Histórico agregado de jugadores (lo guarda pg_cron cada 15 min). */
export async function getPlayerSeries(): Promise<Result<PlayerSeries>> {
  "use cache";
  cacheTag("player-counts");
  try {
    const supabase = createPublicClient();
    const entries = await Promise.all(
      PLAYER_RANGES.map(async (range) => {
        const { data, error } = await supabase.rpc("player_count_series", {
          range_key: range,
        });
        if (error) throw error;
        const rows = (data ?? []) as {
          bucket: string;
          avg_players: number;
          max_players: number;
        }[];
        return [
          range,
          rows.map((r) => ({ t: r.bucket, avg: r.avg_players, max: r.max_players })),
        ] as const;
      }),
    );
    cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
    return { ok: true, data: Object.fromEntries(entries) as PlayerSeries };
  } catch {
    cacheLife({ stale: 30, revalidate: 30, expire: 120 });
    return { ok: false };
  }
}

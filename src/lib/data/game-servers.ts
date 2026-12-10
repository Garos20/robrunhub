import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Result } from "@/lib/types/game";

export type GameServer = {
  id: string;
  region: "EU" | "US";
  opened_at: string;
  next_wipe_at: string;
  exact: boolean;
};

/** Servidores conocidos que aún no han hecho wipe, los más nuevos primero. */
export async function getActiveServers(): Promise<Result<GameServer[]>> {
  "use cache";
  cacheTag("game-servers");
  try {
    const { data, error } = await createPublicClient()
      .from("game_servers")
      .select("id, region, opened_at, next_wipe_at, exact")
      .gt("next_wipe_at", new Date().toISOString())
      .order("opened_at", { ascending: false })
      .limit(1000);
    if (error) throw error;
    cacheLife({ stale: 30, revalidate: 120, expire: 3600 });
    return { ok: true, data: (data ?? []) as GameServer[] };
  } catch {
    cacheLife({ stale: 30, revalidate: 30, expire: 120 });
    return { ok: false };
  }
}

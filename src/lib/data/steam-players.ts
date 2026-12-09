import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Result } from "@/lib/types/game";
import { RANKING_PAGE_SIZE, type PlaytimeSnapshot, type SteamPlayer } from "@/lib/types/steam-players";

// Lecturas públicas (RLS: solo jugadores con perfil público). Se invalidan con la etiqueta "steam-players".
const ERROR_LIFE = { stale: 30, revalidate: 30, expire: 120 };

export async function getRanking(page: number): Promise<Result<{ players: SteamPlayer[]; total: number }>> {
  "use cache";
  cacheTag("steam-players");
  try {
    const from = (page - 1) * RANKING_PAGE_SIZE;
    const { data, error, count } = await createPublicClient()
      .from("steam_players")
      .select("*", { count: "exact" })
      .not("playtime_minutes", "is", null)
      .order("playtime_minutes", { ascending: false })
      .order("steam_id")
      .range(from, from + RANKING_PAGE_SIZE - 1);
    if (error) throw error;
    cacheLife({ stale: 60, revalidate: 600, expire: 86400 });
    return { ok: true, data: { players: (data ?? []) as SteamPlayer[], total: count ?? 0 } };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

export type PlayerProfile = {
  player: SteamPlayer;
  snapshots: PlaytimeSnapshot[];
  rank: number | null;
};

export async function getPlayerProfile(steamId: string): Promise<Result<PlayerProfile | null>> {
  "use cache";
  cacheTag("steam-players", `steam-player-${steamId}`);
  try {
    if (!/^\d{17}$/.test(steamId)) {
      cacheLife("hours");
      return { ok: true, data: null };
    }
    const db = createPublicClient();
    const { data: player, error } = await db
      .from("steam_players")
      .select("*")
      .eq("steam_id", steamId)
      .maybeSingle();
    if (error) throw error;
    if (!player) {
      cacheLife({ stale: 30, revalidate: 60, expire: 600 });
      return { ok: true, data: null };
    }
    const p = player as SteamPlayer;
    const [{ data: snaps, error: snapError }, rankResult] = await Promise.all([
      db
        .from("steam_playtime_snapshots")
        .select("recorded_on, playtime_minutes")
        .eq("steam_id", steamId)
        .order("recorded_on"),
      p.playtime_minutes === null
        ? Promise.resolve({ count: null })
        : db
            .from("steam_players")
            .select("steam_id", { count: "exact", head: true })
            .gt("playtime_minutes", p.playtime_minutes),
    ]);
    if (snapError) throw snapError;
    cacheLife({ stale: 60, revalidate: 600, expire: 86400 });
    return {
      ok: true,
      data: {
        player: p,
        snapshots: (snaps ?? []) as PlaytimeSnapshot[],
        rank: rankResult.count === null ? null : rankResult.count + 1,
      },
    };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

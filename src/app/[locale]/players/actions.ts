"use server";

import { revalidateTag, updateTag } from "next/cache";
import { after } from "next/server";
import { redirect } from "@/i18n/navigation";
import { discoverFriends, lastChecked, refreshPlayers, resolveSteamId, SteamLookupError } from "@/lib/steam-players";
import { createAdminClient } from "@/lib/supabase/admin";

export type LookupState =
  | { status: "idle" }
  | { status: "error"; code: "empty" | "not_found" | "private" | "no_key" | "steam_error" };

// Un mismo jugador no se vuelve a pedir a Steam si se actualizó hace menos de esto.
const FRESH_MS = 10 * 60 * 1000;

export async function lookupPlayer(_prev: LookupState, formData: FormData): Promise<LookupState> {
  const query = String(formData.get("q") ?? "").trim().slice(0, 200);
  const locale = formData.get("locale") === "en" ? "en" : "es";
  if (!query) return { status: "error", code: "empty" };

  let steamId: string;
  try {
    steamId = await resolveSteamId(query);
    const checked = await lastChecked(steamId);
    if (!checked || Date.now() - checked.getTime() > FRESH_MS) {
      const found = await refreshPlayers([steamId]);
      if (found.length === 0) return { status: "error", code: "not_found" };
      updateTag("steam-players");
      updateTag(`steam-player-${steamId}`);
    }
    const { data } = await createAdminClient()
      .from("steam_players")
      .select("is_public, friends_scanned_at")
      .eq("steam_id", steamId)
      .maybeSingle();
    if (!data) return { status: "error", code: "not_found" };
    if (!data.is_public) return { status: "error", code: "private" };
    // Después de responder: sus amigos con ROB RUN y perfil público entran en el ranking.
    if (!data.friends_scanned_at) {
      after(async () => {
        try {
          if ((await discoverFriends(steamId)) > 0) revalidateTag("steam-players", "max");
        } catch {
          // Se reintentará en la tarea diaria.
        }
      });
    }
  } catch (e) {
    if (e instanceof SteamLookupError) return { status: "error", code: e.code };
    return { status: "error", code: "steam_error" };
  }

  return redirect({ href: `/players/${steamId}`, locale });
}

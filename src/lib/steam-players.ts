import "server-only";
import { STEAM_APP_ID } from "@/lib/steam";
import { createAdminClient } from "@/lib/supabase/admin";

// Consultas a la Steam Web API que necesitan clave (STEAM_API_KEY, solo servidor).
const API = "https://api.steampowered.com";

export class SteamLookupError extends Error {
  constructor(public code: "no_key" | "not_found" | "steam_error") {
    super(code);
  }
}

function apiKey() {
  const key = process.env.STEAM_API_KEY?.trim();
  if (!key) throw new SteamLookupError("no_key");
  return key;
}

async function steamGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`${API}/${path}`);
  url.searchParams.set("key", apiKey());
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new SteamLookupError("steam_error");
  return (await res.json()) as T;
}

/**
 * Convierte lo que escribe el usuario en un SteamID64.
 * Acepta: enlace /profiles/7656…, enlace /id/nombre, SteamID64 o el nombre de la URL personalizada.
 */
export async function resolveSteamId(input: string): Promise<string> {
  const text = input.trim();
  const profiles = text.match(/steamcommunity\.com\/profiles\/(\d{17})/i);
  if (profiles) return profiles[1];
  if (/^\d{17}$/.test(text)) return text;

  const vanity = text.match(/steamcommunity\.com\/id\/([^/?#\s]+)/i)?.[1] ?? text;
  if (!/^[A-Za-z0-9_-]{2,32}$/.test(vanity)) throw new SteamLookupError("not_found");

  const json = await steamGet<{ response?: { success?: number; steamid?: string } }>(
    "ISteamUser/ResolveVanityURL/v1/",
    { vanityurl: vanity },
  );
  if (json.response?.success !== 1 || !json.response.steamid) {
    throw new SteamLookupError("not_found");
  }
  return json.response.steamid;
}

type Summary = {
  steamid: string;
  personaname: string;
  avatarfull?: string;
  profileurl?: string;
  communityvisibilitystate?: number; // 3 = público
  timecreated?: number;
};

async function getSummaries(ids: string[]) {
  const out = new Map<string, Summary>();
  for (let i = 0; i < ids.length; i += 100) {
    const json = await steamGet<{ response?: { players?: Summary[] } }>(
      "ISteamUser/GetPlayerSummaries/v2/",
      { steamids: ids.slice(i, i + 100).join(",") },
    );
    for (const p of json.response?.players ?? []) out.set(p.steamid, p);
  }
  return out;
}

/** Horas en ROB RUN. null si los detalles de juego son privados. */
async function getPlaytime(steamId: string) {
  const json = await steamGet<{
    response?: { game_count?: number; games?: { appid: number; playtime_forever?: number; playtime_2weeks?: number }[] };
  }>("IPlayerService/GetOwnedGames/v1/", {
    steamid: steamId,
    include_played_free_games: "1",
    include_appinfo: "0",
    "appids_filter[0]": STEAM_APP_ID,
  });
  const response = json.response;
  // Respuesta vacía = biblioteca privada.
  if (!response || response.game_count === undefined) return null;
  const game = response.games?.find((g) => String(g.appid) === STEAM_APP_ID);
  return { owned: game !== undefined, total: game?.playtime_forever ?? 0, twoWeeks: game?.playtime_2weeks ?? 0 };
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const results: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
      }
    }),
  );
  return results;
}

/**
 * Actualiza los datos y las horas de varios jugadores y guarda la captura del día.
 * Devuelve los SteamID que existen en Steam.
 */
export async function refreshPlayers(steamIds: string[]) {
  const summaries = await getSummaries(steamIds);
  const found = steamIds.filter((id) => summaries.has(id));
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  const rows = await mapLimit(found, 8, async (id) => {
    const s = summaries.get(id)!;
    const playtime = s.communityvisibilitystate === 3 ? await getPlaytime(id).catch(() => null) : null;
    return toRow(s, playtime, now);
  });
  await savePlayers(rows, today);
  return found;
}

type Playtime = Awaited<ReturnType<typeof getPlaytime>>;

function toRow(s: Summary, playtime: Playtime, now: string) {
  return {
    steam_id: s.steamid,
    persona_name: s.personaname,
    avatar_url: s.avatarfull ?? null,
    profile_url: s.profileurl ?? null,
    account_created_at: s.timecreated ? new Date(s.timecreated * 1000).toISOString() : null,
    playtime_minutes: playtime?.total ?? null,
    playtime_2weeks_minutes: playtime?.twoWeeks ?? null,
    is_public: playtime !== null,
    last_checked_at: now,
  };
}

/** Guarda jugadores y la captura de horas del día. */
async function savePlayers(rows: (ReturnType<typeof toRow> & { source?: "friend" })[], today: string) {
  if (rows.length === 0) return;
  const db = createAdminClient();
  const { error } = await db.from("steam_players").upsert(rows, { onConflict: "steam_id" });
  if (error) throw error;

  const snapshots = rows
    .filter((r) => r.playtime_minutes !== null)
    .map((r) => ({ steam_id: r.steam_id, recorded_on: today, playtime_minutes: r.playtime_minutes! }));
  if (snapshots.length) {
    const { error: snapError } = await db
      .from("steam_playtime_snapshots")
      .upsert(snapshots, { onConflict: "steam_id,recorded_on" });
    if (snapError) throw snapError;
  }
}

/** Amigos de un perfil (vacío si su lista de amigos es privada). */
async function getFriendIds(steamId: string) {
  try {
    const json = await steamGet<{ friendslist?: { friends?: { steamid: string }[] } }>("ISteamUser/GetFriendList/v1/", {
      steamid: steamId,
      relationship: "friend",
    });
    return (json.friendslist?.friends ?? []).map((f) => f.steamid).filter((id) => /^\d{17}$/.test(id));
  } catch {
    return [];
  }
}

/**
 * Añade al ranking los amigos de un jugador que tienen ROB RUN, han jugado y tienen el perfil público.
 * Solo mira amigos que aún no están en la web. Devuelve cuántos se han añadido.
 */
export async function discoverFriends(steamId: string, maxFriends = 250) {
  const db = createAdminClient();
  const friends = (await getFriendIds(steamId)).slice(0, maxFriends);
  let added = 0;
  if (friends.length > 0) {
    const { data: known, error } = await db.from("steam_players").select("steam_id").in("steam_id", friends);
    if (error) throw error;
    const knownIds = new Set((known ?? []).map((r) => r.steam_id as string));
    const fresh = friends.filter((id) => !knownIds.has(id));
    const summaries = await getSummaries(fresh);
    const publicIds = fresh.filter((id) => summaries.get(id)?.communityvisibilitystate === 3);
    const now = new Date().toISOString();
    const rows = (
      await mapLimit(publicIds, 8, async (id) => {
        const playtime = await getPlaytime(id).catch(() => null);
        // Solo quien tiene el juego y lo ha jugado
        if (!playtime?.owned || playtime.total <= 0) return null;
        return { ...toRow(summaries.get(id)!, playtime, now), source: "friend" as const };
      })
    ).filter((r) => r !== null);
    await savePlayers(rows, now.slice(0, 10));
    added = rows.length;
  }
  const { error: markError } = await db
    .from("steam_players")
    .update({ friends_scanned_at: new Date().toISOString() })
    .eq("steam_id", steamId);
  if (markError) throw markError;
  return added;
}

/** Jugadores públicos cuyos amigos aún no se han mirado (los de más horas primero). */
export async function playersToExpand(limit: number) {
  const { data, error } = await createAdminClient()
    .from("steam_players")
    .select("steam_id")
    .is("friends_scanned_at", null)
    .eq("is_public", true)
    .order("playtime_minutes", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((r) => r.steam_id as string);
}

/** Último momento en que se actualizó un jugador (para no repetir consultas a Steam). */
export async function lastChecked(steamId: string) {
  const { data } = await createAdminClient()
    .from("steam_players")
    .select("last_checked_at")
    .eq("steam_id", steamId)
    .maybeSingle();
  return data ? new Date(data.last_checked_at as string) : null;
}

/** Los jugadores menos recientes, para la actualización diaria. */
export async function stalestPlayers(limit: number) {
  const { data, error } = await createAdminClient()
    .from("steam_players")
    .select("steam_id")
    .order("last_checked_at", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((r) => r.steam_id as string);
}

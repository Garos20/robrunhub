import { cacheLife } from "next/cache";
import type { Result } from "@/lib/types/game";

// AppID de ROB RUN en Steam (https://store.steampowered.com/app/4262460/).
export const STEAM_APP_ID = process.env.STEAM_APP_ID ?? "4262460";
export const STEAM_STORE_URL = `https://store.steampowered.com/app/${STEAM_APP_ID}/`;

const API = "https://api.steampowered.com";

// Errores: se cachean poco tiempo para reintentar pronto.
const ERROR_LIFE = { stale: 30, revalidate: 30, expire: 120 };

export type CurrentPlayers = { count: number; fetchedAt: string };

/** Jugadores conectados ahora mismo (se refresca como mucho cada minuto). */
export async function getCurrentPlayers(): Promise<Result<CurrentPlayers>> {
  "use cache";
  try {
    const res = await fetch(
      `${API}/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${STEAM_APP_ID}`,
    );
    if (!res.ok) throw new Error(`Steam ${res.status}`);
    const json = (await res.json()) as {
      response?: { player_count?: number; result?: number };
    };
    const count = json.response?.player_count;
    if (json.response?.result !== 1 || typeof count !== "number") {
      throw new Error("Steam: respuesta inesperada");
    }
    cacheLife({ stale: 30, revalidate: 60, expire: 600 });
    return { ok: true, data: { count, fetchedAt: new Date().toISOString() } };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

export type NewsItem = {
  id: string;
  title: string;
  url: string;
  excerpt: string;
  date: string; // ISO
  label: string;
};

// Quita BBCode ([b], [url=…]), HTML y espacios sobrantes del texto de Steam.
function toPlainText(input: string) {
  return input
    .replace(/\{STEAM_CLAN_IMAGE\}\S*/g, " ")
    .replace(/\[\/?[^\]]+\]/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Últimas noticias y parches oficiales del juego. */
export async function getSteamNews(count = 6): Promise<Result<NewsItem[]>> {
  "use cache";
  try {
    const res = await fetch(
      `${API}/ISteamNews/GetNewsForApp/v2/?appid=${STEAM_APP_ID}&count=${count}&maxlength=400&feeds=steam_community_announcements`,
    );
    if (!res.ok) throw new Error(`Steam ${res.status}`);
    const json = (await res.json()) as {
      appnews?: {
        newsitems?: {
          gid: string;
          title: string;
          url: string;
          contents: string;
          date: number;
          feedlabel: string;
        }[];
      };
    };
    const items = (json.appnews?.newsitems ?? []).map((n) => ({
      id: n.gid,
      title: n.title,
      url: n.url,
      excerpt: toPlainText(n.contents),
      date: new Date(n.date * 1000).toISOString(),
      label: n.feedlabel,
    }));
    cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
    return { ok: true, data: items };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

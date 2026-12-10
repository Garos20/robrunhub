import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { discoverFriends, playersToExpand, refreshPlayers, stalestPlayers } from "@/lib/steam-players";

// Vercel Cron (una vez al día, ver vercel.json) actualiza las horas de los jugadores.
// Vercel envía "Authorization: Bearer <CRON_SECRET>" automáticamente.
export const maxDuration = 60;

const PER_RUN = 400;
// Tiempo máximo dedicado a buscar amigos nuevos en cada ejecución.
const FRIENDS_BUDGET_MS = 35_000;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    const started = Date.now();
    const ids = await stalestPlayers(PER_RUN);
    let updated = 0;
    for (let i = 0; i < ids.length; i += 100) {
      updated += (await refreshPlayers(ids.slice(i, i + 100))).length;
    }
    // Con el tiempo que quede, el ranking crece con los amigos de los que más juegan.
    let expanded = 0;
    let added = 0;
    for (const id of await playersToExpand(20)) {
      if (Date.now() - started > FRIENDS_BUDGET_MS) break;
      added += await discoverFriends(id);
      expanded++;
    }
    revalidateTag("steam-players", "max");
    return NextResponse.json({ ok: true, checked: ids.length, updated, expanded, added });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String(e.message) : "error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

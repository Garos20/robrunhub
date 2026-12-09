import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { refreshPlayers, stalestPlayers } from "@/lib/steam-players";

// Vercel Cron (una vez al día, ver vercel.json) actualiza las horas de los jugadores.
// Vercel envía "Authorization: Bearer <CRON_SECRET>" automáticamente.
export const maxDuration = 60;

const PER_RUN = 400;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    const ids = await stalestPlayers(PER_RUN);
    let updated = 0;
    for (let i = 0; i < ids.length; i += 100) {
      updated += (await refreshPlayers(ids.slice(i, i + 100))).length;
    }
    revalidateTag("steam-players", "max");
    return NextResponse.json({ ok: true, checked: ids.length, updated });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String(e.message) : "error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

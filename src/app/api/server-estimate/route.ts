import { revalidateTag } from "next/cache";
import { after, NextResponse, type NextRequest } from "next/server";
import { estimateServer, normalizeServerId } from "@/lib/robrunstatus";
import { createAdminClient } from "@/lib/supabase/admin";

// Consulta la apertura y el próximo wipe de un servidor (datos de ROB RUN Status, CC BY 4.0).
// Cada servidor encontrado se guarda en la lista comunitaria de la página Servidores.
export async function GET(request: NextRequest) {
  const id = normalizeServerId(request.nextUrl.searchParams.get("id") ?? "");
  if (!id) return NextResponse.json({ known: false, reason: "bad_id" }, { status: 400 });
  const result = await estimateServer(id);
  if (!result.ok) return NextResponse.json({ error: "upstream" }, { status: 502 });

  const data = result.data;
  if (data.known) {
    after(async () => {
      const { error } = await createAdminClient()
        .from("game_servers")
        .upsert(
          {
            id: data.id,
            region: data.id.slice(0, 2),
            opened_at: data.openedAt,
            next_wipe_at: data.nextWipeAt,
            exact: data.exact,
            last_checked_at: new Date().toISOString(),
          },
          { onConflict: "id" },
        );
      if (!error) revalidateTag("game-servers", "max");
    });
  }
  return NextResponse.json(data, { headers: { "Cache-Control": "public, max-age=60" } });
}

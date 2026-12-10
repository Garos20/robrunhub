import { NextResponse, type NextRequest } from "next/server";
import { estimateServer, normalizeServerId } from "@/lib/robrunstatus";

// Consulta la apertura y el próximo wipe de un servidor (datos de ROB RUN Status, CC BY 4.0).
export async function GET(request: NextRequest) {
  const id = normalizeServerId(request.nextUrl.searchParams.get("id") ?? "");
  if (!id) return NextResponse.json({ known: false, reason: "bad_id" }, { status: 400 });
  const result = await estimateServer(id);
  if (!result.ok) return NextResponse.json({ error: "upstream" }, { status: 502 });
  return NextResponse.json(result.data, { headers: { "Cache-Control": "public, max-age=60" } });
}

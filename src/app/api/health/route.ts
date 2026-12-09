import { NextResponse } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

// GET /api/health → comprueba que la web llega a Supabase.
export async function GET() {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json(
      { ok: false, supabase: "not_configured" },
      { status: 503 },
    );
  }

  try {
    const res = await fetch(`${env.url}/auth/v1/health`, {
      headers: { apikey: env.anonKey },
      cache: "no-store",
    });
    return NextResponse.json(
      { ok: res.ok, supabase: res.ok ? "ok" : `error_${res.status}` },
      { status: res.ok ? 200 : 502 },
    );
  } catch {
    return NextResponse.json(
      { ok: false, supabase: "unreachable" },
      { status: 502 },
    );
  }
}

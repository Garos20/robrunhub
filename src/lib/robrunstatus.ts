import { cacheLife } from "next/cache";
import type { Result } from "@/lib/types/game";

// Datos abiertos de ROB RUN Status (https://robrunstatus.com/data), licencia CC BY 4.0:
// hay que citar «ROB RUN Status» con enlace. Piden cachear y no pasar de 1 petición/minuto.
export const ROBRUNSTATUS_URL = "https://robrunstatus.com";
const API = `${ROBRUNSTATUS_URL}/api`;

export type ServerStatus = {
  state: "ok" | "warn" | "down" | "unknown";
  label: string;
  since: string | null;
  players: number | null;
  updatedAt: string | null;
  stale: boolean;
  peak24h: number | null;
  peakAll: number | null;
  peakAllAt: string | null;
  reportsLast15: number | null;
  topReport: string | null;
  nextWipe: { eu: string | null; us: string | null; estimate: boolean };
  launch: string | null;
};

type RawStatus = {
  status?: { state?: string; label?: string; cls?: string; since?: string };
  players?: number;
  ts?: string;
  stale?: boolean;
  peak24h?: number;
  peakAll?: number;
  peakAllTs?: string;
  reports?: { last15?: number; top?: string };
  nextWipe?: { eu?: string; us?: string; launch?: string; estimate?: boolean };
};

function toState(raw: RawStatus["status"]): ServerStatus["state"] {
  const v = `${raw?.cls ?? ""} ${raw?.state ?? ""}`.toLowerCase();
  if (/\b(ok|operational|online|up)\b/.test(v)) return "ok";
  if (/(down|outage|offline|bad|major|maint)/.test(v)) return "down";
  if (/(warn|degraded|partial|minor|issue)/.test(v)) return "warn";
  return "unknown";
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown) => (typeof v === "string" && v ? v : null);

const ERROR_LIFE = { stale: 30, revalidate: 60, expire: 300 };

export async function getServerStatus(): Promise<Result<ServerStatus>> {
  "use cache";
  try {
    const res = await fetch(`${API}/status.json`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`robrunstatus ${res.status}`);
    const j = (await res.json()) as RawStatus;
    cacheLife({ stale: 30, revalidate: 60, expire: 600 });
    return {
      ok: true,
      data: {
        state: toState(j.status),
        label: str(j.status?.label) ?? "",
        since: str(j.status?.since),
        players: num(j.players),
        updatedAt: str(j.ts),
        stale: j.stale === true,
        peak24h: num(j.peak24h),
        peakAll: num(j.peakAll),
        peakAllAt: str(j.peakAllTs),
        reportsLast15: num(j.reports?.last15),
        topReport: str(j.reports?.top),
        nextWipe: { eu: str(j.nextWipe?.eu), us: str(j.nextWipe?.us), estimate: j.nextWipe?.estimate !== false },
        launch: str(j.nextWipe?.launch),
      },
    };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

/** Fechas (ISO) de los wipes de los últimos 7 días, más recientes primero. */
export async function getRecentWipes(): Promise<Result<string[]>> {
  "use cache";
  try {
    const res = await fetch(`${API}/ccu.json?range=7d`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`robrunstatus ${res.status}`);
    const j = (await res.json()) as { wipes?: unknown[]; launchWipes?: unknown[] };
    const launch = new Set((j.launchWipes ?? []).filter((v) => typeof v === "number"));
    const wipes = (j.wipes ?? [])
      .filter((v): v is number => typeof v === "number" && !launch.has(v) && v * 1000 <= Date.now())
      .sort((a, b) => b - a)
      .map((s) => new Date(s * 1000).toISOString());
    cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
    return { ok: true, data: wipes };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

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
  /** Próxima tanda de servidores nuevos por región. */
  nextFresh: { eu: string | null; us: string | null };
  launch: string | null;
  incident: { title: string; status: string; region: string; startedAt: string | null } | null;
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
  nextFreshServer?: { eu?: string; us?: string };
  latestIncident?: { title?: string; status?: string; region?: string; started_at?: string };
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
        nextFresh: {
          eu: str(j.nextFreshServer?.eu) ?? str(j.nextWipe?.eu),
          us: str(j.nextFreshServer?.us) ?? str(j.nextWipe?.us),
        },
        launch: str(j.nextWipe?.launch),
        incident: str(j.latestIncident?.title)
          ? {
              title: str(j.latestIncident?.title) ?? "",
              status: str(j.latestIncident?.status) ?? "",
              region: str(j.latestIncident?.region) ?? "",
              startedAt: str(j.latestIncident?.started_at),
            }
          : null,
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

export type Incident = {
  id: number;
  startedAt: string;
  resolvedAt: string | null;
  minutes: number | null;
  status: string;
  region: string;
  title: string;
};

/** Divide una línea CSV respetando las comillas. */
function splitCsv(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out;
}

/** Registro de incidencias (caídas, mantenimientos), más recientes primero. */
export async function getIncidents(limit = 8): Promise<Result<Incident[]>> {
  "use cache";
  try {
    const res = await fetch(`${ROBRUNSTATUS_URL}/data/incidents.csv`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`robrunstatus ${res.status}`);
    const rows = (await res.text())
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#"))
      .slice(1)
      .map(splitCsv);
    const list = rows
      .map(([id, started, resolved, minutes, status, region, title]) => ({
        id: Number(id),
        startedAt: started,
        resolvedAt: resolved || null,
        minutes: minutes ? Number(minutes) : null,
        status: status ?? "",
        region: region ?? "",
        title: title ?? "",
      }))
      .filter((r) => Number.isFinite(r.id) && r.startedAt && r.title)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, limit);
    cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
    return { ok: true, data: list };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

export type ServerEstimate =
  | { known: false; reason: "not_reported" | "bad_id" | "unknown" }
  | { known: true; id: string; openedAt: string; nextWipeAt: string; exact: boolean; raided: boolean };

/** Normaliza lo que escribe el jugador ("eu 6107", "EU-6107", "us1234") a "EU 6107". */
export function normalizeServerId(input: string): string | null {
  const m = input.trim().toUpperCase().match(/^(EU|US)(?:-0)?[\s-]*(\d{1,5})$/);
  return m ? `${m[1]} ${m[2]}` : null;
}

/** Hora de apertura y del próximo wipe de un servidor concreto. */
export async function estimateServer(id: string): Promise<Result<ServerEstimate>> {
  "use cache";
  try {
    const res = await fetch(`${ROBRUNSTATUS_URL}/api/server-estimate?id=${encodeURIComponent(id)}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`robrunstatus ${res.status}`);
    const j = (await res.json()) as {
      known?: boolean;
      reason?: string;
      id?: string;
      opened_ms?: number;
      next_wipe_ms?: number;
      exact?: boolean;
      raided?: boolean;
    };
    cacheLife({ stale: 60, revalidate: 60, expire: 600 });
    if (j.known && typeof j.opened_ms === "number" && typeof j.next_wipe_ms === "number") {
      return {
        ok: true,
        data: {
          known: true,
          id: (j.id ?? id).replace(/-0(?= )/, ""),
          openedAt: new Date(j.opened_ms).toISOString(),
          nextWipeAt: new Date(j.next_wipe_ms).toISOString(),
          exact: j.exact === true,
          raided: j.raided === true,
        },
      };
    }
    const reason = j.reason === "not_reported" || j.reason === "bad_id" ? j.reason : "unknown";
    return { ok: true, data: { known: false, reason } };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

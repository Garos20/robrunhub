"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { getAdminEmail, getAdminSession, isAdminConfigured } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  DATA_STATUSES,
  RISK_LEVELS,
  WEAPON_CATEGORIES,
} from "@/lib/types/game";

export type FormState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "error"; code: "config" | "forbidden" | "invalid" | "db"; field?: string; message?: string };

// Las Server Actions no pueden leer el idioma de la URL: llega en un campo oculto.
function readLocale(formData: FormData) {
  return formData.get("locale") === "en" ? "en" : "es";
}

// ── Login con enlace mágico ──────────────────────────────────────────────
export async function requestMagicLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const adminEmail = getAdminEmail();
  if (!isAdminConfigured() || !adminEmail) return { status: "error", code: "config" };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  // Misma respuesta para cualquier email: no revela cuál es el de administración.
  if (email === adminEmail) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
    const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    const locale = readLocale(formData);
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${proto}://${host}/api/auth/callback?next=/${locale}/admin` },
    });
    if (error) return { status: "error", code: "db", message: error.message };
  }
  return { status: "sent" };
}

export async function signOut(formData: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect({ href: "/admin", locale: readLocale(formData) });
}

// ── Lectura de campos del formulario ─────────────────────────────────────
class InvalidField extends Error {
  constructor(public field: string) {
    super(field);
  }
}

function text(fd: FormData, name: string) {
  const v = String(fd.get(name) ?? "").trim();
  return v === "" ? null : v;
}
function required(fd: FormData, name: string) {
  const v = text(fd, name);
  if (v === null) throw new InvalidField(name);
  return v;
}
function number(fd: FormData, name: string, { integer = false, min = 0 } = {}) {
  const raw = text(fd, name);
  if (raw === null) return null;
  const n = Number(raw.replace(",", "."));
  if (!Number.isFinite(n) || n < min || (integer && !Number.isInteger(n))) throw new InvalidField(name);
  return n;
}
function oneOf<T extends string>(fd: FormData, name: string, allowed: readonly T[]) {
  const v = text(fd, name);
  if (v === null) return null;
  if (!allowed.includes(v as T)) throw new InvalidField(name);
  return v as T;
}
function url(fd: FormData, name: string) {
  const v = text(fd, name);
  if (v === null) return null;
  if (!/^https?:\/\//i.test(v)) throw new InvalidField(name);
  return v;
}
function slug(fd: FormData) {
  const v = required(fd, "slug").toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)) throw new InvalidField("slug");
  return v;
}
function common(fd: FormData) {
  return {
    slug: slug(fd),
    name_en: required(fd, "name_en"),
    name_es: text(fd, "name_es"),
    description_en: text(fd, "description_en"),
    description_es: text(fd, "description_es"),
    image_url: url(fd, "image_url"),
    source_url: url(fd, "source_url"),
    status: oneOf(fd, "status", DATA_STATUSES) ?? "pendiente",
  };
}

async function guard(): Promise<FormState | null> {
  if (!isAdminConfigured()) return { status: "error", code: "config" };
  const { isAdmin } = await getAdminSession();
  return isAdmin ? null : { status: "error", code: "forbidden" };
}

type Table = "weapons" | "heists";

async function save(
  table: Table,
  formData: FormData,
  build: (fd: FormData) => Record<string, unknown>,
): Promise<FormState> {
  const denied = await guard();
  if (denied) return denied;

  let row: Record<string, unknown>;
  try {
    row = build(formData);
  } catch (e) {
    if (e instanceof InvalidField) return { status: "error", code: "invalid", field: e.field };
    throw e;
  }

  const id = text(formData, "id");
  const db = createAdminClient();
  const { error } = id
    ? await db.from(table).update(row).eq("id", id)
    : await db.from(table).insert(row);
  if (error) return { status: "error", code: "db", message: error.message };

  updateTag(table);
  return redirect({ href: "/admin", locale: readLocale(formData) });
}

export async function saveWeapon(_prev: FormState, formData: FormData): Promise<FormState> {
  return save("weapons", formData, (fd) => ({
    ...common(fd),
    category: oneOf(fd, "category", WEAPON_CATEGORIES),
    damage: number(fd, "damage"),
    fire_rate: number(fd, "fire_rate"),
    magazine_size: number(fd, "magazine_size", { integer: true }),
    reload_time: number(fd, "reload_time"),
    range: number(fd, "range"),
    price: number(fd, "price", { integer: true }),
  }));
}

export async function saveHeist(_prev: FormState, formData: FormData): Promise<FormState> {
  return save("heists", formData, (fd) => {
    const row = {
      ...common(fd),
      loot_min: number(fd, "loot_min", { integer: true }),
      loot_max: number(fd, "loot_max", { integer: true }),
      risk: oneOf(fd, "risk", RISK_LEVELS),
      players_min: number(fd, "players_min", { integer: true, min: 1 }),
      players_max: number(fd, "players_max", { integer: true, min: 1 }),
      players_recommended: number(fd, "players_recommended", { integer: true, min: 1 }),
      duration_minutes: number(fd, "duration_minutes", { integer: true }),
    };
    if (row.loot_min !== null && row.loot_max !== null && row.loot_min > row.loot_max) {
      throw new InvalidField("loot_max");
    }
    if (row.players_min !== null && row.players_max !== null && row.players_min > row.players_max) {
      throw new InvalidField("players_max");
    }
    return row;
  });
}

export async function deleteItem(formData: FormData) {
  const denied = await guard();
  if (denied) return;
  const table = formData.get("table") === "heists" ? "heists" : "weapons";
  const id = text(formData, "id");
  if (id) {
    await createAdminClient().from(table).delete().eq("id", id);
    updateTag(table);
  }
  redirect({ href: "/admin", locale: readLocale(formData) });
}

import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Heist, Result, Weapon } from "@/lib/types/game";

const ERROR_LIFE = { stale: 30, revalidate: 30, expire: 120 };

// Los datos del juego cambian poco: se cachean horas y el panel de
// administración invalida las etiquetas "weapons" / "heists" al guardar.

export async function getWeapons(): Promise<Result<Weapon[]>> {
  "use cache";
  cacheTag("weapons");
  try {
    const { data, error } = await createPublicClient()
      .from("weapons")
      .select("*, weapon_marks(*)")
      .order("name_en");
    if (error) throw error;
    cacheLife("hours");
    return { ok: true, data: (data ?? []) as Weapon[] };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

export async function getWeapon(slug: string): Promise<Result<Weapon | null>> {
  "use cache";
  cacheTag("weapons");
  try {
    const { data, error } = await createPublicClient()
      .from("weapons")
      .select("*, weapon_marks(*)")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    cacheLife("hours");
    return { ok: true, data: (data as Weapon | null) ?? null };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

export async function getHeists(): Promise<Result<Heist[]>> {
  "use cache";
  cacheTag("heists");
  try {
    const { data, error } = await createPublicClient()
      .from("heists")
      .select("*")
      .order("name_en");
    if (error) throw error;
    cacheLife("hours");
    return { ok: true, data: (data ?? []) as Heist[] };
  } catch {
    cacheLife(ERROR_LIFE);
    return { ok: false };
  }
}

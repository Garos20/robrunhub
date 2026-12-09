import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Heist, Weapon } from "@/lib/types/game";

// Lecturas del panel: siempre frescas (sin caché) y con service role.
// Llamar solo después de comprobar la sesión de administración (AdminGate).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listForAdmin(table: "weapons" | "heists") {
  const { data, error } = await createAdminClient()
    .from(table)
    .select("id, slug, name_en, name_es, status, updated_at")
    .order("name_en");
  if (error) throw error;
  return data as Pick<Weapon, "id" | "slug" | "name_en" | "name_es" | "status" | "updated_at">[];
}

export async function getWeaponById(id: string) {
  if (!UUID.test(id)) return null;
  const { data, error } = await createAdminClient().from("weapons").select("*, weapon_marks(*)").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Weapon | null;
}

export async function getHeistById(id: string) {
  if (!UUID.test(id)) return null;
  const { data, error } = await createAdminClient().from("heists").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Heist | null;
}

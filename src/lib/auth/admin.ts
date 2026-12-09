import "server-only";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// Solo una cuenta puede administrar: la de ADMIN_EMAIL (en .env.local / Vercel, nunca en el repo).
export function getAdminEmail() {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
}

export function isAdminConfigured() {
  return Boolean(getAdminEmail() && process.env.SUPABASE_SERVICE_ROLE_KEY && getSupabaseEnv());
}

export async function getSessionUser() {
  if (!getSupabaseEnv()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function getAdminSession() {
  const user = await getSessionUser();
  const adminEmail = getAdminEmail();
  const isAdmin = Boolean(user?.email && adminEmail && user.email.toLowerCase() === adminEmail);
  return { user, isAdmin };
}

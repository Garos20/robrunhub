import { createBrowserClient } from "@supabase/ssr";
import { requireSupabaseEnv } from "./env";

// Cliente para componentes de cliente ("use client").
export function createClient() {
  const { url, anonKey } = requireSupabaseEnv();
  return createBrowserClient(url, anonKey);
}

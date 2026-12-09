import { createClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "./env";

// Cliente sin cookies ni sesión: solo para leer datos públicos.
// Se puede usar dentro de funciones con "use cache".
export function createPublicClient() {
  const { url, anonKey } = requireSupabaseEnv();
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

import { createServerClient } from "@supabase/ssr";
import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { getSupabaseEnv } from "./lib/supabase/env";

// Detecta el idioma y redirige "/" a "/es" o "/en".
const intl = createMiddleware(routing);

const ADMIN_PATH = /^\/(es|en)\/admin(\/|$)/;

export default async function proxy(request: NextRequest) {
  const response = intl(request);

  // En el panel de administración, refresca la sesión de Supabase
  // (los Server Components no pueden escribir cookies).
  const env = getSupabaseEnv();
  if (!env || !ADMIN_PATH.test(request.nextUrl.pathname)) return response;

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  // Todo salvo API, internos de Next/Vercel y archivos con extensión.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};

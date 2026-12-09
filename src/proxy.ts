import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Detecta el idioma y redirige "/" a "/es" o "/en".
export default createMiddleware(routing);

export const config = {
  // Todo salvo API, internos de Next/Vercel y archivos con extensión.
  matcher: "/((?!api|_next|_vercel|.*\..*).*)",
};

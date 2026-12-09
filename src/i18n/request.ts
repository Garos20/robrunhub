import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { routing } from "./routing";

export default getRequestConfig(async ({ locale }) => {
  // El idioma sale del segmento [locale] de la URL (root param),
  // salvo que una función lo pida explícitamente.
  const candidate = locale ?? (await rootLocale());
  const resolved = hasLocale(routing.locales, candidate)
    ? candidate
    : routing.defaultLocale;

  return {
    locale: resolved,
    // Fechas del servidor en UTC; las horas locales del usuario se formatean en el cliente.
    timeZone: "UTC",
    messages: (await import(`../../messages/${resolved}.json`)).default,
  };
});

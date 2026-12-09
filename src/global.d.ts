import type { AppLocale } from "@/i18n/routing";
import type messages from "../messages/es.json";

// Tipado estricto: las claves de traducción se comprueban al compilar.
declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof messages;
  }
}

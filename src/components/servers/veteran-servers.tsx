import { CpuIcon, ExternalLinkIcon, ShieldCheckIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { SectionTitle } from "@/components/common/section-title";

/** Anuncio oficial de los servidores con requisitos de entrada («Seasoned servers»). */
const ANNOUNCEMENT = {
  url: "https://store.steampowered.com/news/app/4262460/view/1850460853003599",
  date: "2026-12-01T14:10:32Z",
};

/** Servidores veteranos: qué son, qué piden para entrar y el horario (pendiente hasta que Kefir lo publique). */
export async function VeteranServers({ index }: { index: string }) {
  const [t, tc, format] = await Promise.all([getTranslations("Servers.veterans"), getTranslations("Common"), getFormatter()]);
  const date = format.dateTime(new Date(ANNOUNCEMENT.date), { dateStyle: "long" });

  return (
    <section aria-labelledby="servers-veterans" id="veteranos" className="scroll-mt-24">
      <SectionTitle index={index} id="servers-veterans" title={t("title")} />
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="flex flex-col gap-4">
          <p className="eyebrow">{t("eyebrow", { date })}</p>
          <p className="voice text-3xl leading-tight md:text-4xl">{t("lead")}</p>
          <p className="text-base text-foreground/85">{t("intro")}</p>
          <p className="text-sm text-muted-foreground">{t("separate")}</p>
          <p className="text-sm text-muted-foreground">{t("sameAnticheat")}</p>
          <a
            href={ANNOUNCEMENT.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex w-fit items-center gap-1.5 font-mono text-xs tracking-widest text-primary uppercase hover:underline"
          >
            {t("source")}
            <ExternalLinkIcon className="size-3.5" aria-hidden />
          </a>
        </div>

        <div className="border bg-card/40">
          {/* Requisito de entrada: uno de los dos */}
          <div className="border-b px-5 py-4 md:px-7">
            <p className="eyebrow text-foreground">{t("entry")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("entryNote")}</p>
          </div>
          <div className="grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div className="px-5 py-6 md:px-7">
              <p className="font-mono text-5xl leading-none tracking-tighter whitespace-nowrap text-primary tabular-nums xl:text-6xl">{t("jailValue")}</p>
              <p className="mt-3 text-sm text-foreground/80">{t("jail")}</p>
            </div>
            <div className="flex items-center gap-3 px-5 sm:flex-col sm:px-0" aria-hidden>
              <span className="h-px flex-1 bg-border sm:h-auto sm:w-px" />
              <span className="voice text-2xl text-muted-foreground">{t("or")}</span>
              <span className="h-px flex-1 bg-border sm:h-auto sm:w-px" />
            </div>
            <span className="sr-only">{t("or")}</span>
            <div className="px-5 py-6 md:px-7">
              <p className="font-mono text-5xl leading-none tracking-tighter whitespace-nowrap text-primary tabular-nums xl:text-6xl">{t("spendValue")}</p>
              <p className="mt-3 text-sm text-foreground/80">{t("spend")}</p>
            </div>
          </div>

          {/* Siempre, en el PC */}
          <div className="border-t px-5 py-5 md:px-7">
            <p className="eyebrow">{t("andPc")}</p>
            <ul className="mt-3 flex flex-wrap gap-3">
              {[
                { label: t("tpm"), Icon: CpuIcon },
                { label: t("secureBoot"), Icon: ShieldCheckIcon },
              ].map(({ label, Icon }) => (
                <li key={label} className="inline-flex items-center gap-2 border px-3 py-2 text-sm">
                  <Icon className="size-4 text-primary" aria-hidden />
                  {label}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">{t("mayChange")}</p>
          </div>

          {/* Horario: aún no publicado */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-hazard/5 px-5 py-5 md:px-7">
            <div>
              <p className="eyebrow">{t("schedule")}</p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">{t("scheduleNote")}</p>
            </div>
            <span className="border border-hazard/50 px-2.5 py-1 font-mono text-xs tracking-widest text-hazard uppercase" title={tc("pendingHint")}>
              {tc("pending")}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

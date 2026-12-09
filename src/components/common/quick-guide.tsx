import { GraduationCapIcon, SwordsIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

/** Dos listas cortas de consejos: para quien empieza y para quien ya juega. */
export async function QuickGuide({ beginner, veteran }: { beginner: string[]; veteran: string[] }) {
  const t = await getTranslations("Guide");
  const columns = [
    { title: t("beginner"), items: beginner, Icon: GraduationCapIcon },
    { title: t("veteran"), items: veteran, Icon: SwordsIcon },
  ];
  return (
    <section aria-labelledby="quick-guide" className="rounded-xl border bg-card p-5">
      <h2 id="quick-guide" className="text-lg font-semibold uppercase">
        {t("title")}
      </h2>
      <div className="mt-3 grid gap-5 md:grid-cols-2">
        {columns.map(({ title, items, Icon }) => (
          <div key={title}>
            <h3 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal text-primary normal-case">
              <Icon className="size-4" aria-hidden />
              {title}
            </h3>
            <ul className="mt-2 flex flex-col gap-1.5 text-sm">
              {items.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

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
    <section aria-labelledby="quick-guide" className="border-t pt-8">
      <h2 id="quick-guide" className="eyebrow">
        {t("title")}
      </h2>
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        {columns.map(({ title, items, Icon }) => (
          <div key={title}>
            <h3 className="voice flex items-center gap-2 text-3xl text-foreground">
              <Icon className="size-4 text-primary" aria-hidden />
              {title}
            </h3>
            <ul className="mt-4 flex flex-col divide-y text-[0.95rem] text-foreground/85">
              {items.map((tip) => (
                <li key={tip} className="py-2.5">
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

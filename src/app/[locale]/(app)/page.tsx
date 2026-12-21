"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { PageBody, PageHeader } from "@/components/app/page";
import { ADMIN_NAV } from "@/lib/nav";
import { useCan, useMe } from "@/lib/session";

/** The start page. The party search and the pipeline come in Phase 3; until then it lists
 * the company set-up screens the user may open. */
export default function HomePage() {
  const t = useTranslations("home");
  const nav = useTranslations("nav");
  const locale = useLocale();
  const can = useCan();
  const { data: me } = useMe();
  const items = ADMIN_NAV.filter((item) => can(item.action));
  const firstName = me?.user.first_name || me?.user.username || "";

  return (
    <PageBody>
      <PageHeader title={t("title", { name: firstName })} description={t("hint")} />
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("nothing")}</p>
      ) : (
        <section aria-labelledby="setup" className="flex flex-col gap-3">
          <h2 id="setup" className="text-sm font-medium text-muted-foreground">
            {t("setup")}
          </h2>
          <ul className="flex flex-col divide-y border-y">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key}>
                  <Link
                    href={`/${locale}${item.href}`}
                    className="flex items-center gap-3 py-3 text-sm hover:text-foreground/70 focus-visible:underline focus-visible:outline-none"
                  >
                    <Icon className="size-4 text-muted-foreground" aria-hidden />
                    <span className="font-medium">{nav(item.key)}</span>
                    <span className="text-muted-foreground">{t(`about.${item.key}`)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </PageBody>
  );
}

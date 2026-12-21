"use client";

import { useTranslations } from "next-intl";

import { PageBody, PageHeader } from "@/components/app/page";

/** S-1.4/1.5 Users: a labelled placeholder. Adding users and assigning roles waits for the
 * owner's answers to Q-33 (who may assign roles) and Q-35 (accounts in several companies). */
export default function UsersPage() {
  const t = useTranslations("users");
  return (
    <PageBody>
      <PageHeader title={t("title")} />
      <div className="flex flex-col gap-2 border border-dashed px-6 py-10">
        <p className="font-medium">{t("blockedTitle")}</p>
        <p className="max-w-prose text-sm text-muted-foreground">{t("blockedHint")}</p>
        <p className="text-xs text-muted-foreground" dir="ltr">
          Q-33 · Q-35
        </p>
      </div>
    </PageBody>
  );
}

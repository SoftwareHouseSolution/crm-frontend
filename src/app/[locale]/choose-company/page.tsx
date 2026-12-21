"use client";

import { ChevronRight, ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { CenteredMessage, LogOutButton } from "@/components/app/shell";
import { ErrorState } from "@/components/app/states";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useMe, useName } from "@/lib/session";

/** S-1.2 Choose a company: for a user with several companies and none active yet. */
export default function ChooseCompanyPage() {
  const t = useTranslations("chooseCompany");
  const locale = useLocale();
  const router = useRouter();
  const name = useName();
  const { data: me, isPending } = useMe();
  const [choosing, setChoosing] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const Arrow = locale === "ar" ? ChevronLeft : ChevronRight;

  useEffect(() => {
    if (me === null) router.replace(`/${locale}/login`);
    else if (me && me.active_company !== null) router.replace(`/${locale}`);
  }, [me, locale, router]);

  async function choose(company: number) {
    setChoosing(company);
    setError(null);
    try {
      await api("/auth/company", { method: "POST", body: { company } });
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load on purpose: it drops the previous session's cached data
      window.location.assign(`/${locale}`);
    } catch (caught) {
      setError(caught);
      setChoosing(null);
    }
  }

  if (isPending || !me) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Skeleton className="h-40 w-80" />
      </div>
    );
  }
  if (me.companies.length === 0) {
    return (
      <CenteredMessage title={t("noneTitle")} hint={t("noneHint")}>
        <LogOutButton />
      </CenteredMessage>
    );
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="flex w-full max-w-md flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("hint")}</p>
        </div>
        {error !== null && <ErrorState error={error} />}
        <ul className="flex flex-col divide-y border">
          {me.companies.map((company) => (
            <li key={company.id}>
              <button
                type="button"
                onClick={() => choose(company.id)}
                disabled={choosing !== null}
                className="flex w-full items-center gap-3 px-4 py-3 text-start transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none disabled:opacity-60"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{company.name}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {[name(company.role), name(company.branch)].filter(Boolean).join(" — ")}
                  </span>
                </span>
                <Arrow className="size-4 text-muted-foreground" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <div>
          <LogOutButton />
        </div>
      </div>
    </div>
  );
}

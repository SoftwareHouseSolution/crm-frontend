"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

/** Previous / next for a paged list, with "21–40 of 87". Arrows follow the reading direction. */
export function Pager({
  page,
  pageSize,
  count,
  onPage,
}: {
  page: number;
  pageSize: number;
  count: number;
  onPage: (page: number) => void;
}) {
  const t = useTranslations("common");
  const rtl = useLocale() === "ar";
  const last = Math.max(1, Math.ceil(count / pageSize));
  if (last === 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(count, page * pageSize);
  const Previous = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;
  return (
    <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
      <span className="tabular-nums">{t("range", { from, to, count })}</span>
      <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t("previous")}>
        <Previous />
      </Button>
      <Button variant="outline" size="icon-sm" disabled={page >= last} onClick={() => onPage(page + 1)} aria-label={t("next")}>
        <Next />
      </Button>
    </div>
  );
}

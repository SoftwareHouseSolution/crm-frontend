"use client";

import { Lock, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useErrorText } from "@/lib/errors";

// The empty, loading, error and no-permission states every screen has (UI_PLAN).

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 border border-dashed px-6 py-10">
      <p className="font-medium">{title}</p>
      {hint && <p className="max-w-prose text-sm text-muted-foreground">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  const t = useTranslations("states");
  return (
    <div className="flex flex-col gap-2" aria-busy="true" aria-label={t("loading")}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-9 w-full rounded-md" />
      ))}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const t = useTranslations("states");
  const { general } = useErrorText();
  return (
    <div role="alert" className="flex items-start gap-3 border border-destructive/30 bg-destructive/5 px-4 py-3">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
      <div className="flex flex-col gap-2">
        <p className="text-sm">{general(error) ?? t("error")}</p>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="self-start">
            {t("retry")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function NoPermission() {
  const t = useTranslations("states");
  return (
    <div className="flex items-start gap-3 border px-4 py-6">
      <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div>
        <p className="font-medium">{t("noPermissionTitle")}</p>
        <p className="text-sm text-muted-foreground">{t("noPermissionHint")}</p>
      </div>
    </div>
  );
}

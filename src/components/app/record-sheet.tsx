"use client";

import { X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { FormEvent, ReactNode } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { directionOf, type Locale } from "@/i18n/locales";

/** The add/edit drawer of a record. It opens from the end side: the right in English, the
 * left in Arabic (RTL). */
export function RecordSheet({
  open,
  onOpenChange,
  title,
  description,
  error,
  saving,
  canSave = true,
  onSubmit,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  error?: string;
  saving: boolean;
  canSave?: boolean;
  onSubmit: () => void;
  children: ReactNode;
}) {
  const t = useTranslations("common");
  const side = directionOf(useLocale() as Locale) === "rtl" ? "left" : "right";

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!saving) onSubmit();
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={side} showCloseButton={false} className="w-full gap-0 sm:max-w-md">
        <form onSubmit={submit} className="flex h-full flex-col">
          <SheetHeader className="flex-row items-start justify-between gap-4 border-b">
            <div className="flex flex-col gap-1">
              <SheetTitle>{title}</SheetTitle>
              {description && <SheetDescription>{description}</SheetDescription>}
            </div>
            <SheetClose asChild>
              <Button variant="ghost" size="icon-sm" type="button" aria-label={t("close")}>
                <X />
              </Button>
            </SheetClose>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {children}
          </div>
          <SheetFooter className="flex-row justify-end gap-2 border-t">
            <SheetClose asChild>
              <Button variant="outline" type="button">
                {t("cancel")}
              </Button>
            </SheetClose>
            {canSave && (
              <Button type="submit" disabled={saving}>
                {saving ? t("saving") : t("save")}
              </Button>
            )}
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { ActiveSwitch } from "@/components/app/active-switch";
import { Field } from "@/components/app/field";
import { PageBody, PageHeader } from "@/components/app/page";
import { RecordSheet } from "@/components/app/record-sheet";
import { EmptyState, ErrorState, LoadingRows, NoPermission } from "@/components/app/states";
import { StatusDot } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useErrorText } from "@/lib/errors";
import { useApiQuery, useSaveRecord } from "@/lib/queries";
import { useCan, useName } from "@/lib/session";
import type { Branch } from "@/lib/types";

const FIELDS = ["code", "name_en", "name_ar", "is_active"] as const;
type Form = { code: string; name_en: string; name_ar: string; is_active: boolean };
const EMPTY: Form = { code: "", name_en: "", name_ar: "", is_active: true };

/** S-2.2 Branches: added and edited, deactivated, never deleted. */
export default function BranchesPage() {
  const t = useTranslations("branches");
  const tc = useTranslations("common");
  const can = useCan();
  const name = useName();
  const list = useApiQuery<Branch[]>("/branches", undefined, can("branches.view"));
  const [editing, setEditing] = useState<Branch | "new" | null>(null);
  const manage = can("branches.manage");

  if (!can("branches.view")) {
    return (
      <PageBody>
        <PageHeader title={t("title")} />
        <NoPermission />
      </PageBody>
    );
  }

  const add = manage ? (
    <Button onClick={() => setEditing("new")}>
      <Plus aria-hidden />
      {t("add")}
    </Button>
  ) : null;

  return (
    <PageBody>
      <PageHeader title={t("title")} description={t("hint")} actions={add} />
      {list.isPending ? (
        <LoadingRows />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.length === 0 ? (
        <EmptyState title={t("emptyTitle")} hint={t("emptyHint")} action={add} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32">{t("code")}</TableHead>
              <TableHead>{tc("name")}</TableHead>
              <TableHead className="w-32">{tc("status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.data.map((branch) => (
              <TableRow
                key={branch.id}
                className="cursor-pointer"
                onClick={() => setEditing(branch)}
              >
                <TableCell className="font-medium" dir="ltr">
                  {branch.code}
                </TableCell>
                <TableCell>
                  <button type="button" className="text-start hover:underline focus-visible:underline focus-visible:outline-none">
                    {name(branch)}
                  </button>
                </TableCell>
                <TableCell>
                  <StatusDot
                    tone={branch.is_active ? "success" : "muted"}
                    label={branch.is_active ? tc("active") : tc("inactive")}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editing !== null && (
        <BranchSheet
          branch={editing === "new" ? null : editing}
          canEdit={manage}
          onClose={() => setEditing(null)}
        />
      )}
    </PageBody>
  );
}

function BranchSheet({
  branch,
  canEdit,
  onClose,
}: {
  branch: Branch | null;
  canEdit: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("branches");
  const tc = useTranslations("common");
  const { field, general } = useErrorText();
  const [form, setForm] = useState<Form>(branch ?? EMPTY);
  const save = useSaveRecord<Branch>("/branches");
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  function submit() {
    save.mutate(
      { id: branch?.id, body: form },
      {
        onSuccess: () => {
          toast.success(t("saved"));
          onClose();
        },
      },
    );
  }

  return (
    <RecordSheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={branch ? t("edit") : t("add")}
      description={t("sheetHint")}
      error={general(save.error, FIELDS)}
      saving={save.isPending}
      canSave={canEdit}
      onSubmit={submit}
    >
      <fieldset disabled={!canEdit} className="flex flex-col gap-4">
        <Field label={t("code")} error={field(save.error, "code")} required>
          {(props) => (
            <Input {...props} dir="ltr" value={form.code} onChange={(e) => set({ code: e.target.value })} />
          )}
        </Field>
        <Field label={tc("nameEn")} error={field(save.error, "name_en")} required>
          {(props) => (
            <Input {...props} dir="ltr" lang="en" value={form.name_en} onChange={(e) => set({ name_en: e.target.value })} />
          )}
        </Field>
        <Field label={tc("nameAr")} error={field(save.error, "name_ar")} required>
          {(props) => (
            <Input {...props} dir="rtl" lang="ar" value={form.name_ar} onChange={(e) => set({ name_ar: e.target.value })} />
          )}
        </Field>
        <ActiveSwitch
          checked={form.is_active}
          onChange={(is_active) => set({ is_active })}
          label={tc("active")}
          hint={t("activeHint")}
        />
      </fieldset>
    </RecordSheet>
  );
}

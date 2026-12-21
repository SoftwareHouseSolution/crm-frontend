"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ActiveSwitch } from "@/components/app/active-switch";
import { Choice } from "@/components/app/choice";
import { Field } from "@/components/app/field";
import { PageBody, PageHeader } from "@/components/app/page";
import { RecordSheet } from "@/components/app/record-sheet";
import { EmptyState, ErrorState, LoadingRows, NoPermission } from "@/components/app/states";
import { StatusDot } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useErrorText } from "@/lib/errors";
import { useApiQuery, useSaveRecord } from "@/lib/queries";
import { useCan, useName, useRefreshMe } from "@/lib/session";
import type { ActionInfo, Role } from "@/lib/types";

const FIELDS = ["name_en", "name_ar", "is_active", "permissions"] as const;
const SCOPES = ["own", "team", "branch", "all"] as const;

/** S-1.6/1.7 Roles: a role is a bundle of actions, each with a data scope when it touches
 * records. Who may assign roles is Q-33. */
export default function RolesPage() {
  const t = useTranslations("roles");
  const tc = useTranslations("common");
  const can = useCan();
  const name = useName();
  const roles = useApiQuery<Role[]>("/roles", undefined, can("roles.view"));
  const actions = useApiQuery<ActionInfo[]>("/actions", undefined, can("roles.view"));
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const manage = can("roles.manage");

  if (!can("roles.view")) {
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
      {roles.isPending || actions.isPending ? (
        <LoadingRows />
      ) : roles.error || actions.error ? (
        <ErrorState error={roles.error ?? actions.error} onRetry={() => (roles.refetch(), actions.refetch())} />
      ) : roles.data.length === 0 ? (
        <EmptyState title={t("emptyTitle")} hint={t("emptyHint")} action={add} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tc("name")}</TableHead>
              <TableHead className="w-40">{t("permissionCount")}</TableHead>
              <TableHead className="w-32">{tc("status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {roles.data.map((role) => (
              <TableRow key={role.id} className="cursor-pointer" onClick={() => setEditing(role)}>
                <TableCell className="font-medium">
                  <button type="button" className="text-start hover:underline focus-visible:underline focus-visible:outline-none">
                    {name(role)}
                  </button>
                </TableCell>
                <TableCell className="tabular-nums">{Object.keys(role.permissions).length}</TableCell>
                <TableCell>
                  <StatusDot
                    tone={role.is_active ? "success" : "muted"}
                    label={role.is_active ? tc("active") : t("archived")}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editing !== null && actions.data && (
        <RoleSheet
          role={editing === "new" ? null : editing}
          actions={actions.data}
          canEdit={manage}
          onClose={() => setEditing(null)}
        />
      )}
    </PageBody>
  );
}

type Form = { name_en: string; name_ar: string; is_active: boolean; permissions: Record<string, string> };

function RoleSheet({
  role,
  actions,
  canEdit,
  onClose,
}: {
  role: Role | null;
  actions: ActionInfo[];
  canEdit: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("roles");
  const tc = useTranslations("common");
  const ta = useTranslations("actions");
  const { field, general } = useErrorText();
  const refreshMe = useRefreshMe();
  const save = useSaveRecord<Role>("/roles");
  const [form, setForm] = useState<Form>(
    role
      ? { name_en: role.name_en, name_ar: role.name_ar, is_active: role.is_active, permissions: role.permissions }
      : { name_en: "", name_ar: "", is_active: true, permissions: {} },
  );
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  const areas = useMemo(() => {
    const grouped = new Map<string, ActionInfo[]>();
    for (const action of actions) grouped.set(action.area, [...(grouped.get(action.area) ?? []), action]);
    return [...grouped.entries()];
  }, [actions]);

  function toggle(action: ActionInfo, on: boolean) {
    const permissions = { ...form.permissions };
    if (on) permissions[action.code] = action.scoped ? "own" : "";
    else delete permissions[action.code];
    set({ permissions });
  }

  function submit() {
    save.mutate(
      { id: role?.id, body: form },
      {
        onSuccess: () => {
          toast.success(t("saved"));
          // The user's own role may have changed: reload their permissions.
          refreshMe();
          onClose();
        },
      },
    );
  }

  const label = (action: ActionInfo) => (ta.has(action.code) ? ta(action.code) : action.label);

  return (
    <RecordSheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={role ? t("edit") : t("add")}
      description={t("sheetHint")}
      error={general(save.error, FIELDS)}
      saving={save.isPending}
      canSave={canEdit}
      onSubmit={submit}
    >
      <fieldset disabled={!canEdit} className="flex flex-col gap-4">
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
        <div className="flex flex-col gap-3 border-t pt-4">
          <div>
            <p className="text-sm font-medium">{t("permissions")}</p>
            <p className="text-xs text-muted-foreground">{t("permissionsHint")}</p>
          </div>
          {field(save.error, "permissions") && (
            <p className="text-xs text-destructive">{field(save.error, "permissions")}</p>
          )}
          {areas.map(([area, list]) => (
            <fieldset key={area} className="flex flex-col gap-2">
              <legend className="mb-1 text-xs font-medium text-muted-foreground">
                {ta.has(`areas.${area}`) ? ta(`areas.${area}`) : area}
              </legend>
              {list.map((action) => {
                const granted = action.code in form.permissions;
                const id = `action-${action.code}`;
                return (
                  <div key={action.code} className="flex min-h-8 items-center gap-3">
                    <Checkbox
                      id={id}
                      checked={granted}
                      onCheckedChange={(value) => toggle(action, value === true)}
                    />
                    <label htmlFor={id} className="flex-1 text-sm">
                      {label(action)}
                    </label>
                    {action.scoped && granted && (
                      <Choice
                        className="w-32"
                        value={form.permissions[action.code]}
                        onChange={(scope) => set({ permissions: { ...form.permissions, [action.code]: scope } })}
                        options={SCOPES.map((scope) => ({ value: scope, label: t(`scopes.${scope}`) }))}
                      />
                    )}
                  </div>
                );
              })}
            </fieldset>
          ))}
        </div>
      </fieldset>
    </RecordSheet>
  );
}

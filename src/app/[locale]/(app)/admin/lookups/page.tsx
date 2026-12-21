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
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useErrorText } from "@/lib/errors";
import { useApiQuery, useSaveRecord } from "@/lib/queries";
import { useCan, useName } from "@/lib/session";
import type { LookupType, LookupValue } from "@/lib/types";
import { cn } from "@/lib/utils";

const FIELDS = ["code", "name_en", "name_ar", "parent", "order", "is_active", "flags"] as const;

/** S-2.3 Lookups: the lists are defined by the system (D-12); a company edits their values.
 * Values are hidden, never deleted, and keep their code (R-32). */
export default function LookupsPage() {
  const t = useTranslations("lookups");
  const tl = useTranslations("lookupTypes");
  const can = useCan();
  const types = useApiQuery<LookupType[]>("/lookups/types", undefined, can("lookups.view"));
  const [chosen, setChosen] = useState<string | null>(null);

  if (!can("lookups.view")) {
    return (
      <PageBody>
        <PageHeader title={t("title")} />
        <NoPermission />
      </PageBody>
    );
  }
  const typeLabel = (type: LookupType) => (tl.has(type.code) ? tl(type.code) : type.label);
  const current = types.data?.find((type) => type.code === chosen) ?? types.data?.[0];

  return (
    <PageBody>
      <PageHeader title={t("title")} description={t("hint")} />
      {types.isPending ? (
        <LoadingRows />
      ) : types.error ? (
        <ErrorState error={types.error} onRetry={() => types.refetch()} />
      ) : (
        <div className="grid gap-6 md:grid-cols-[14rem_minmax(0,1fr)]">
          <TypeList types={types.data} current={current?.code} onChoose={setChosen} label={typeLabel} />
          {current && <Values type={current} types={types.data} typeLabel={typeLabel} />}
        </div>
      )}
    </PageBody>
  );
}

function TypeList({
  types,
  current,
  onChoose,
  label,
}: {
  types: LookupType[];
  current?: string;
  onChoose: (code: string) => void;
  label: (type: LookupType) => string;
}) {
  const t = useTranslations("lookups");
  const ta = useTranslations("lookupAreas");
  const areas = useMemo(() => {
    const grouped = new Map<string, LookupType[]>();
    for (const type of types) grouped.set(type.area, [...(grouped.get(type.area) ?? []), type]);
    return [...grouped.entries()];
  }, [types]);

  return (
    <nav aria-label={t("lists")} className="flex flex-col gap-4">
      {areas.map(([area, list]) => (
        <div key={area} className="flex flex-col gap-1">
          <p className="px-2 text-xs font-medium text-muted-foreground">{ta.has(area) ? ta(area) : area}</p>
          {list.map((type) => (
            <button
              key={type.code}
              type="button"
              onClick={() => onChoose(type.code)}
              aria-current={type.code === current ? "true" : undefined}
              className={cn(
                "rounded-md px-2 py-1.5 text-start text-sm transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                type.code === current && "bg-muted font-medium",
              )}
            >
              {label(type)}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}

function Values({
  type,
  types,
  typeLabel,
}: {
  type: LookupType;
  types: LookupType[];
  typeLabel: (type: LookupType) => string;
}) {
  const t = useTranslations("lookups");
  const tc = useTranslations("common");
  const tf = useTranslations("lookupFlags");
  const can = useCan();
  const name = useName();
  const manage = can("lookups.manage");
  const values = useApiQuery<LookupValue[]>("/lookups/values", { type: type.code });
  const parentType = types.find((other) => other.code === type.parent);
  const parents = useApiQuery<LookupValue[]>(
    "/lookups/values",
    { type: type.parent ?? "" },
    parentType !== undefined,
  );
  const [editing, setEditing] = useState<LookupValue | "new" | null>(null);
  const parentName = (id: number | null) => name(parents.data?.find((p) => p.id === id));

  const add = manage ? (
    <Button onClick={() => setEditing("new")}>
      <Plus aria-hidden />
      {t("add")}
    </Button>
  ) : null;

  return (
    <section aria-labelledby="values-title" className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 id="values-title" className="font-medium">
            {typeLabel(type)}
          </h2>
          {parentType && (
            <p className="text-sm text-muted-foreground">{t("underParent", { parent: typeLabel(parentType) })}</p>
          )}
        </div>
        {add}
      </div>
      {values.isPending ? (
        <LoadingRows />
      ) : values.error ? (
        <ErrorState error={values.error} onRetry={() => values.refetch()} />
      ) : values.data.length === 0 ? (
        <EmptyState title={t("emptyTitle")} hint={t("emptyHint")} action={add} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tc("name")}</TableHead>
              {parentType && <TableHead>{typeLabel(parentType)}</TableHead>}
              {type.flags.map((flag) => (
                <TableHead key={flag.code}>{tf.has(flag.code) ? tf(flag.code) : flag.label}</TableHead>
              ))}
              <TableHead className="w-20">{t("order")}</TableHead>
              <TableHead className="w-28">{tc("status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {values.data.map((value) => (
              <TableRow key={value.id} className="cursor-pointer" onClick={() => setEditing(value)}>
                <TableCell>
                  <button type="button" className="text-start font-medium hover:underline focus-visible:underline focus-visible:outline-none">
                    {name(value)}
                  </button>
                </TableCell>
                {parentType && <TableCell>{parentName(value.parent)}</TableCell>}
                {type.flags.map((flag) => (
                  <TableCell key={flag.code}>{value.flags[flag.code] ? tc("yes") : tc("no")}</TableCell>
                ))}
                <TableCell className="tabular-nums">{value.order}</TableCell>
                <TableCell>
                  <StatusDot
                    tone={value.is_active ? "success" : "muted"}
                    label={value.is_active ? t("shown") : t("hidden")}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editing !== null && (
        <ValueSheet
          key={editing === "new" ? "new" : editing.id}
          type={type}
          value={editing === "new" ? null : editing}
          parents={parents.data ?? []}
          parentLabel={parentType ? typeLabel(parentType) : ""}
          canEdit={manage}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

type Form = {
  code: string;
  name_en: string;
  name_ar: string;
  parent: string;
  order: string;
  is_active: boolean;
  flags: Record<string, boolean>;
};

function ValueSheet({
  type,
  value,
  parents,
  parentLabel,
  canEdit,
  onClose,
}: {
  type: LookupType;
  value: LookupValue | null;
  parents: LookupValue[];
  parentLabel: string;
  canEdit: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("lookups");
  const tc = useTranslations("common");
  const tf = useTranslations("lookupFlags");
  const name = useName();
  const { field, general } = useErrorText();
  const save = useSaveRecord<LookupValue>("/lookups/values");
  const [form, setForm] = useState<Form>(() => ({
    code: value?.code ?? "",
    name_en: value?.name_en ?? "",
    name_ar: value?.name_ar ?? "",
    parent: value?.parent ? String(value.parent) : "",
    order: String(value?.order ?? 0),
    is_active: value?.is_active ?? true,
    flags: value?.flags ?? Object.fromEntries(type.flags.map((flag) => [flag.code, flag.default])),
  }));
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  // A hidden parent can stay where it is, but cannot be chosen anew (R-32).
  const parentOptions = parents
    .filter((p) => p.is_active || String(p.id) === form.parent)
    .map((p) => ({ value: String(p.id), label: name(p) }));

  function submit() {
    const body: Record<string, unknown> = {
      name_en: form.name_en,
      name_ar: form.name_ar,
      order: Number(form.order) || 0,
      is_active: form.is_active,
      flags: form.flags,
    };
    if (type.parent) body.parent = form.parent ? Number(form.parent) : null;
    if (!value) {
      body.type = type.code;
      if (form.code.trim()) body.code = form.code.trim();
    }
    save.mutate(
      { id: value?.id, body },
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
      title={value ? t("edit") : t("add")}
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
        {type.parent && (
          <Field label={parentLabel} error={field(save.error, "parent")} required>
            {(props) => (
              <Choice
                id={props.id}
                invalid={props["aria-invalid"]}
                describedBy={props["aria-describedby"]}
                value={form.parent}
                onChange={(parent) => set({ parent })}
                options={parentOptions}
                disabled={!canEdit}
              />
            )}
          </Field>
        )}
        <Field
          label={t("code")}
          error={field(save.error, "code")}
          hint={value ? t("codeFixed") : t("codeHint")}
        >
          {(props) => (
            <Input
              {...props}
              dir="ltr"
              value={form.code}
              readOnly={value !== null}
              onChange={(e) => set({ code: e.target.value })}
            />
          )}
        </Field>
        <Field label={t("order")} error={field(save.error, "order")} hint={t("orderHint")}>
          {(props) => (
            <Input
              {...props}
              dir="ltr"
              inputMode="numeric"
              className="w-28"
              value={form.order}
              onChange={(e) => set({ order: e.target.value.replace(/\D/g, "") })}
            />
          )}
        </Field>
        {type.flags.map((flag) => (
          <div key={flag.code} className="flex items-center justify-between gap-4">
            <label htmlFor={`flag-${flag.code}`} className="text-sm font-medium">
              {tf.has(flag.code) ? tf(flag.code) : flag.label}
            </label>
            <Switch
              id={`flag-${flag.code}`}
              checked={form.flags[flag.code] ?? flag.default}
              onCheckedChange={(on) => set({ flags: { ...form.flags, [flag.code]: on } })}
            />
          </div>
        ))}
        {field(save.error, "flags") && <p className="text-xs text-destructive">{field(save.error, "flags")}</p>}
        <ActiveSwitch
          checked={form.is_active}
          onChange={(is_active) => set({ is_active })}
          label={t("shown")}
          hint={t("hiddenHint")}
        />
      </fieldset>
    </RecordSheet>
  );
}

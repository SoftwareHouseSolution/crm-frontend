"use client";

import { Plus, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ActiveSwitch } from "@/components/app/active-switch";
import { Choice, type Option } from "@/components/app/choice";
import { Field } from "@/components/app/field";
import { PageBody, PageHeader } from "@/components/app/page";
import { Pager } from "@/components/app/pager";
import { RecordSheet } from "@/components/app/record-sheet";
import { EmptyState, ErrorState, LoadingRows, NoPermission } from "@/components/app/states";
import { StatusDot } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { Page } from "@/lib/api";
import { useErrorText } from "@/lib/errors";
import { useApiQuery, useSaveRecord } from "@/lib/queries";
import { useCan, useName } from "@/lib/session";
import type { Branch, Department, StaffKind, StaffMember } from "@/lib/types";

const KINDS: StaffKind[] = ["sales", "driver", "employee"];

/** S-2.4 Staff and S-2.5 Departments (M-06). People are deactivated, never deleted. */
export default function StaffPage() {
  const t = useTranslations("staff");
  const can = useCan();
  if (!can("staff.view")) {
    return (
      <PageBody>
        <PageHeader title={t("title")} />
        <NoPermission />
      </PageBody>
    );
  }
  return (
    <PageBody>
      <PageHeader title={t("title")} description={t("hint")} />
      <Tabs defaultValue="staff" className="gap-4">
        <TabsList>
          <TabsTrigger value="staff">{t("people")}</TabsTrigger>
          <TabsTrigger value="departments">{t("departments")}</TabsTrigger>
        </TabsList>
        <TabsContent value="staff">
          <People />
        </TabsContent>
        <TabsContent value="departments">
          <Departments />
        </TabsContent>
      </Tabs>
    </PageBody>
  );
}

function useBranchesAndDepartments() {
  const can = useCan();
  const branches = useApiQuery<Branch[]>("/branches", undefined, can("branches.view"));
  const departments = useApiQuery<Department[]>("/departments");
  return { branches: branches.data ?? [], departments: departments.data ?? [] };
}

function People() {
  const t = useTranslations("staff");
  const tc = useTranslations("common");
  const can = useCan();
  const name = useName();
  const manage = can("staff.manage");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [active, setActive] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<StaffMember | "new" | null>(null);
  const { branches, departments } = useBranchesAndDepartments();

  // Search after the user stops typing for a moment.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const list = useApiQuery<Page<StaffMember>>("/staff", { q: search, kind, active, page, page_size: 25 });
  const branchName = (id: number | null) => name(branches.find((b) => b.id === id));
  const departmentName = (id: number | null) => name(departments.find((d) => d.id === id));
  const add = manage ? (
    <Button onClick={() => setEditing("new")}>
      <Plus aria-hidden />
      {t("add")}
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            className="ps-8"
            placeholder={t("search")}
            aria-label={t("search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Choice
          className="w-40"
          value={kind}
          onChange={(value) => (setKind(value), setPage(1))}
          noneLabel={t("allKinds")}
          options={KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))}
        />
        <Choice
          className="w-40"
          value={active}
          onChange={(value) => (setActive(value), setPage(1))}
          noneLabel={tc("allStatuses")}
          options={[
            { value: "true", label: tc("active") },
            { value: "false", label: tc("inactive") },
          ]}
        />
        <div className="ms-auto">{add}</div>
      </div>
      {list.isPending ? (
        <LoadingRows />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.count === 0 ? (
        search || kind || active ? (
          <EmptyState title={tc("noMatchTitle")} hint={tc("noMatchHint")} />
        ) : (
          <EmptyState title={t("emptyTitle")} hint={t("emptyHint")} action={add} />
        )
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tc("name")}</TableHead>
                <TableHead>{t("kind")}</TableHead>
                <TableHead>{t("branch")}</TableHead>
                <TableHead>{t("department")}</TableHead>
                <TableHead>{t("phone")}</TableHead>
                <TableHead>{t("login")}</TableHead>
                <TableHead className="w-28">{tc("status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.results.map((person) => (
                <TableRow key={person.id} className="cursor-pointer" onClick={() => setEditing(person)}>
                  <TableCell>
                    <button type="button" className="text-start font-medium hover:underline focus-visible:underline focus-visible:outline-none">
                      {name(person)}
                    </button>
                  </TableCell>
                  <TableCell>{t(`kinds.${person.kind}`)}</TableCell>
                  <TableCell>{branchName(person.branch)}</TableCell>
                  <TableCell>{departmentName(person.department)}</TableCell>
                  <TableCell className="tabular-nums">
                    <span dir="ltr">{person.phone}</span>
                  </TableCell>
                  <TableCell>
                    <span dir="ltr">{person.login ?? ""}</span>
                  </TableCell>
                  <TableCell>
                    <StatusDot
                      tone={person.is_active ? "success" : "muted"}
                      label={person.is_active ? tc("active") : tc("inactive")}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager page={list.data.page} pageSize={list.data.page_size} count={list.data.count} onPage={setPage} />
        </>
      )}
      {editing !== null && (
        <PersonSheet
          person={editing === "new" ? null : editing}
          branches={branches}
          departments={departments}
          canEdit={manage}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

const PERSON_FIELDS = [
  "kind",
  "name_en",
  "name_ar",
  "branch",
  "department",
  "phone",
  "email",
  "start_date",
  "note",
  "membership",
  "is_active",
] as const;

type PersonForm = {
  kind: string;
  name_en: string;
  name_ar: string;
  branch: string;
  department: string;
  phone: string;
  email: string;
  start_date: string;
  note: string;
  is_active: boolean;
};

/** Options of records; an inactive one shows only when the record already has it (M-06). */
function options<T extends { id: number; is_active: boolean }>(
  rows: T[],
  current: string,
  label: (row: T) => string,
): Option[] {
  return rows
    .filter((row) => row.is_active || String(row.id) === current)
    .map((row) => ({ value: String(row.id), label: label(row) }));
}

function PersonSheet({
  person,
  branches,
  departments,
  canEdit,
  onClose,
}: {
  person: StaffMember | null;
  branches: Branch[];
  departments: Department[];
  canEdit: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("staff");
  const tc = useTranslations("common");
  const name = useName();
  const { field, general } = useErrorText();
  const save = useSaveRecord<StaffMember>("/staff");
  const [form, setForm] = useState<PersonForm>(() => ({
    kind: person?.kind ?? "sales",
    name_en: person?.name_en ?? "",
    name_ar: person?.name_ar ?? "",
    branch: person?.branch ? String(person.branch) : "",
    department: person?.department ? String(person.department) : "",
    phone: person?.phone ?? "",
    email: person?.email ?? "",
    start_date: person?.start_date ?? "",
    note: person?.note ?? "",
    is_active: person?.is_active ?? true,
  }));
  const set = (patch: Partial<PersonForm>) => setForm((f) => ({ ...f, ...patch }));

  function submit() {
    save.mutate(
      {
        id: person?.id,
        body: {
          ...form,
          branch: form.branch ? Number(form.branch) : null,
          department: form.department ? Number(form.department) : null,
          start_date: form.start_date || null,
        },
      },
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
      title={person ? t("edit") : t("add")}
      description={t("sheetHint")}
      error={general(save.error, PERSON_FIELDS)}
      saving={save.isPending}
      canSave={canEdit}
      onSubmit={submit}
    >
      <fieldset disabled={!canEdit} className="flex flex-col gap-4">
        <Field label={t("kind")} error={field(save.error, "kind")} required>
          {(props) => (
            <Choice
              id={props.id}
              invalid={props["aria-invalid"]}
              describedBy={props["aria-describedby"]}
              value={form.kind}
              onChange={(kind) => set({ kind })}
              options={KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))}
              disabled={!canEdit}
            />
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
        <Field label={t("department")} error={field(save.error, "department")} required={form.kind === "employee"} hint={t("departmentHint")}>
          {(props) => (
            <Choice
              id={props.id}
              invalid={props["aria-invalid"]}
              describedBy={props["aria-describedby"]}
              value={form.department}
              onChange={(department) => set({ department })}
              noneLabel={tc("none")}
              options={options(departments, form.department, name)}
              disabled={!canEdit}
            />
          )}
        </Field>
        <Field label={t("branch")} error={field(save.error, "branch")}>
          {(props) => (
            <Choice
              id={props.id}
              invalid={props["aria-invalid"]}
              describedBy={props["aria-describedby"]}
              value={form.branch}
              onChange={(branch) => set({ branch })}
              noneLabel={tc("none")}
              options={options(branches, form.branch, name)}
              disabled={!canEdit}
            />
          )}
        </Field>
        <Field label={t("phone")} error={field(save.error, "phone")} hint={t("phoneHint")}>
          {(props) => (
            <Input {...props} dir="ltr" type="tel" inputMode="tel" autoComplete="off" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
          )}
        </Field>
        <Field label={t("email")} error={field(save.error, "email")}>
          {(props) => (
            <Input {...props} dir="ltr" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
          )}
        </Field>
        <Field label={t("startDate")} error={field(save.error, "start_date")}>
          {(props) => (
            <Input {...props} type="date" className="w-44" value={form.start_date} onChange={(e) => set({ start_date: e.target.value })} />
          )}
        </Field>
        <Field label={t("note")} error={field(save.error, "note")}>
          {(props) => <Textarea {...props} rows={3} value={form.note} onChange={(e) => set({ note: e.target.value })} />}
        </Field>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{t("login")}</p>
          <p className="text-sm" dir={person?.login ? "ltr" : undefined}>
            {person?.login ?? <span className="text-muted-foreground">{t("noLogin")}</span>}
          </p>
          <p className="text-xs text-muted-foreground">{t("loginHint")}</p>
        </div>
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

function Departments() {
  const t = useTranslations("staff");
  const tc = useTranslations("common");
  const can = useCan();
  const name = useName();
  const manage = can("staff.manage");
  const list = useApiQuery<Department[]>("/departments");
  const { branches } = useBranchesAndDepartments();
  const [editing, setEditing] = useState<Department | "new" | null>(null);
  const add = manage ? (
    <Button onClick={() => setEditing("new")}>
      <Plus aria-hidden />
      {t("addDepartment")}
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">{add}</div>
      {list.isPending ? (
        <LoadingRows />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.length === 0 ? (
        <EmptyState title={t("noDepartmentsTitle")} hint={t("noDepartmentsHint")} action={add} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tc("name")}</TableHead>
              <TableHead>{t("branch")}</TableHead>
              <TableHead className="w-28">{tc("status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.data.map((department) => (
              <TableRow key={department.id} className="cursor-pointer" onClick={() => setEditing(department)}>
                <TableCell>
                  <button type="button" className="text-start font-medium hover:underline focus-visible:underline focus-visible:outline-none">
                    {name(department)}
                  </button>
                </TableCell>
                <TableCell>{name(branches.find((b) => b.id === department.branch))}</TableCell>
                <TableCell>
                  <StatusDot
                    tone={department.is_active ? "success" : "muted"}
                    label={department.is_active ? tc("active") : tc("inactive")}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editing !== null && (
        <DepartmentSheet
          department={editing === "new" ? null : editing}
          branches={branches}
          canEdit={manage}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function DepartmentSheet({
  department,
  branches,
  canEdit,
  onClose,
}: {
  department: Department | null;
  branches: Branch[];
  canEdit: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("staff");
  const tc = useTranslations("common");
  const name = useName();
  const { field, general } = useErrorText();
  const save = useSaveRecord<Department>("/departments", ["/staff"]);
  const [form, setForm] = useState({
    name_en: department?.name_en ?? "",
    name_ar: department?.name_ar ?? "",
    branch: department?.branch ? String(department.branch) : "",
    is_active: department?.is_active ?? true,
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  function submit() {
    save.mutate(
      { id: department?.id, body: { ...form, branch: form.branch ? Number(form.branch) : null } },
      {
        onSuccess: () => {
          toast.success(t("departmentSaved"));
          onClose();
        },
      },
    );
  }

  return (
    <RecordSheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={department ? t("editDepartment") : t("addDepartment")}
      error={general(save.error, ["name_en", "name_ar", "branch", "is_active"])}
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
        <Field label={t("branch")} error={field(save.error, "branch")}>
          {(props) => (
            <Choice
              id={props.id}
              invalid={props["aria-invalid"]}
              describedBy={props["aria-describedby"]}
              value={form.branch}
              onChange={(branch) => set({ branch })}
              noneLabel={tc("none")}
              options={options(branches, form.branch, name)}
              disabled={!canEdit}
            />
          )}
        </Field>
        <ActiveSwitch checked={form.is_active} onChange={(is_active) => set({ is_active })} label={tc("active")} />
      </fieldset>
    </RecordSheet>
  );
}

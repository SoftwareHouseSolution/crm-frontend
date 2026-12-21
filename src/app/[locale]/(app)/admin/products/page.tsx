"use client";

import { Pencil, Plus, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { ActiveSwitch } from "@/components/app/active-switch";
import { Choice } from "@/components/app/choice";
import { Field } from "@/components/app/field";
import { PageBody, PageHeader } from "@/components/app/page";
import { Pager } from "@/components/app/pager";
import { RecordSheet } from "@/components/app/record-sheet";
import { EmptyState, ErrorState, LoadingRows, NoPermission } from "@/components/app/states";
import { StatusDot } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Page } from "@/lib/api";
import { useErrorText } from "@/lib/errors";
import { useApiQuery, useSaveRecord } from "@/lib/queries";
import { useCan, useMe, useName } from "@/lib/session";
import type { Product, ProductGroup } from "@/lib/types";
import { cn } from "@/lib/utils";

const METALS = ["gold", "silver"] as const;

/** S-2.6 Products (M-07, D-13 to D-16): groups on the start side, products in a table.
 * Products are hidden, never deleted. The Excel import comes in Phase 8 (Q-40). */
export default function ProductsPage() {
  const t = useTranslations("products");
  const can = useCan();
  const groups = useApiQuery<ProductGroup[]>("/product-groups", undefined, can("catalog.view"));
  const [group, setGroup] = useState<number | null>(null);
  const [editingGroup, setEditingGroup] = useState<ProductGroup | "new" | null>(null);
  const manage = can("catalog.manage");

  if (!can("catalog.view")) {
    return (
      <PageBody>
        <PageHeader title={t("title")} />
        <NoPermission />
      </PageBody>
    );
  }
  const addGroup = manage ? (
    <Button variant="outline" onClick={() => setEditingGroup("new")}>
      <Plus aria-hidden />
      {t("addGroup")}
    </Button>
  ) : null;

  return (
    <PageBody>
      <PageHeader title={t("title")} description={t("hint")} />
      {groups.isPending ? (
        <LoadingRows />
      ) : groups.error ? (
        <ErrorState error={groups.error} onRetry={() => groups.refetch()} />
      ) : groups.data.length === 0 ? (
        <EmptyState title={t("noGroupsTitle")} hint={t("noGroupsHint")} action={addGroup} />
      ) : (
        <div className="grid gap-6 md:grid-cols-[14rem_minmax(0,1fr)]">
          <GroupList
            groups={groups.data}
            current={group}
            onChoose={setGroup}
            onEdit={manage ? setEditingGroup : undefined}
            addGroup={addGroup}
          />
          {/* A new group starts again at page 1. */}
          <Products key={group ?? "all"} groups={groups.data} group={group} />
        </div>
      )}
      {editingGroup !== null && (
        <GroupSheet
          group={editingGroup === "new" ? null : editingGroup}
          onClose={() => setEditingGroup(null)}
        />
      )}
    </PageBody>
  );
}

function GroupList({
  groups,
  current,
  onChoose,
  onEdit,
  addGroup,
}: {
  groups: ProductGroup[];
  current: number | null;
  onChoose: (id: number | null) => void;
  onEdit?: (group: ProductGroup) => void;
  addGroup: ReactNode;
}) {
  const t = useTranslations("products");
  const tc = useTranslations("common");
  const name = useName();
  const item = (active: boolean) =>
    cn(
      "flex-1 rounded-md px-2 py-1.5 text-start text-sm transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
      active && "bg-muted font-medium",
    );
  return (
    <nav aria-label={t("groups")} className="flex flex-col gap-1">
      <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">{t("groups")}</p>
      <button type="button" className={item(current === null)} aria-current={current === null ? "true" : undefined} onClick={() => onChoose(null)}>
        {t("allGroups")}
      </button>
      {groups.map((group) => (
        <div key={group.id} className="group/row flex items-center gap-1">
          <button
            type="button"
            className={cn(item(current === group.id), !group.is_active && "text-muted-foreground")}
            aria-current={current === group.id ? "true" : undefined}
            onClick={() => onChoose(group.id)}
          >
            {name(group)}
            {!group.is_active && <span className="ms-1 text-xs">({tc("hidden")})</span>}
          </button>
          {onEdit && (
            <Button
              variant="ghost"
              size="icon-xs"
              className="opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
              aria-label={t("editGroupNamed", { name: name(group) })}
              onClick={() => onEdit(group)}
            >
              <Pencil />
            </Button>
          )}
        </div>
      ))}
      {addGroup && <div className="mt-3">{addGroup}</div>}
    </nav>
  );
}

function Products({ groups, group }: { groups: ProductGroup[]; group: number | null }) {
  const t = useTranslations("products");
  const tc = useTranslations("common");
  const can = useCan();
  const name = useName();
  const manage = can("catalog.manage");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [metal, setMetal] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const list = useApiQuery<Page<Product>>("/products", { q: search, group, metal, page, page_size: 25 });
  const add = manage ? (
    <Button onClick={() => setEditing("new")}>
      <Plus aria-hidden />
      {t("add")}
    </Button>
  ) : null;

  return (
    <section className="flex min-w-0 flex-col gap-4" aria-label={t("products")}>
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
          className="w-36"
          value={metal}
          onChange={(value) => (setMetal(value), setPage(1))}
          noneLabel={t("allMetals")}
          options={METALS.map((value) => ({ value, label: t(`metals.${value}`) }))}
        />
        <div className="ms-auto">{add}</div>
      </div>
      {list.isPending ? (
        <LoadingRows />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.count === 0 ? (
        search || metal || group ? (
          <EmptyState title={tc("noMatchTitle")} hint={tc("noMatchHint")} action={add} />
        ) : (
          <EmptyState title={t("emptyTitle")} hint={t("emptyHint")} action={add} />
        )
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-28">{t("code")}</TableHead>
                <TableHead>{tc("name")}</TableHead>
                <TableHead>{t("metal")}</TableHead>
                <TableHead className="text-end">{t("weight")}</TableHead>
                <TableHead className="text-end">{t("sellingMaking")}</TableHead>
                <TableHead className="w-24">{tc("status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.results.map((product) => (
                <TableRow key={product.id} className="cursor-pointer" onClick={() => setEditing(product)}>
                  <TableCell>
                    <span dir="ltr" className="font-medium">
                      {product.code}
                    </span>
                  </TableCell>
                  <TableCell>
                    <button type="button" className="text-start hover:underline focus-visible:underline focus-visible:outline-none">
                      {name(product)}
                    </button>
                  </TableCell>
                  <TableCell>
                    {t(`metals.${product.metal}`)} <span className="tabular-nums text-muted-foreground">{product.karat}</span>
                  </TableCell>
                  <TableCell className="text-end tabular-nums">{product.weight}</TableCell>
                  <TableCell className="text-end tabular-nums">{product.selling_making_charge}</TableCell>
                  <TableCell>
                    <StatusDot
                      tone={product.is_active ? "success" : "muted"}
                      label={product.is_active ? tc("shown") : tc("hidden")}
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
        <ProductSheet
          product={editing === "new" ? null : editing}
          groups={groups}
          defaultGroup={group}
          canEdit={manage}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

const PRODUCT_FIELDS = [
  "code",
  "name_en",
  "name_ar",
  "group",
  "metal",
  "karat",
  "weight",
  "cost_making_charge",
  "selling_making_charge",
  "is_active",
] as const;

type ProductForm = {
  code: string;
  name_en: string;
  name_ar: string;
  group: string;
  metal: string;
  karat: string;
  weight: string;
  cost_making_charge: string;
  selling_making_charge: string;
  is_active: boolean;
};

/** Keeps only digits and one decimal point, with at most ``places`` decimals (D-14). The
 * value stays a string: amounts are never turned into floats. */
function decimalInput(value: string, places: number): string {
  const cleaned = value.replace(/[^\d.]/g, "");
  const [whole, ...rest] = cleaned.split(".");
  if (rest.length === 0) return whole;
  return `${whole}.${rest.join("").slice(0, places)}`;
}

function ProductSheet({
  product,
  groups,
  defaultGroup,
  canEdit,
  onClose,
}: {
  product: Product | null;
  groups: ProductGroup[];
  defaultGroup: number | null;
  canEdit: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("products");
  const tc = useTranslations("common");
  const name = useName();
  const { data: me } = useMe();
  const karats = me?.company_settings?.karats ?? {};
  const { field, general } = useErrorText();
  const save = useSaveRecord<Product>("/products");
  const [form, setForm] = useState<ProductForm>(() => ({
    code: product?.code ?? "",
    name_en: product?.name_en ?? "",
    name_ar: product?.name_ar ?? "",
    group: String(product?.group ?? defaultGroup ?? ""),
    metal: product?.metal ?? "gold",
    karat: product?.karat ?? "",
    weight: product?.weight ?? "",
    cost_making_charge: product?.cost_making_charge ?? "",
    selling_making_charge: product?.selling_making_charge ?? "",
    is_active: product?.is_active ?? true,
  }));
  const set = (patch: Partial<ProductForm>) => setForm((f) => ({ ...f, ...patch }));
  const karatOptions = (karats[form.metal] ?? []).map((value) => ({ value, label: value }));
  if (form.karat && !karatOptions.some((option) => option.value === form.karat)) {
    // A karat the company no longer lists stays visible on the product that has it.
    karatOptions.push({ value: form.karat, label: form.karat });
  }
  const groupOptions = groups
    .filter((g) => g.is_active || String(g.id) === form.group)
    .map((g) => ({ value: String(g.id), label: name(g) }));

  function submit() {
    save.mutate(
      {
        id: product?.id,
        body: {
          ...form,
          group: form.group ? Number(form.group) : null,
          // An empty number is sent as null, so the server answers "required", not "not valid".
          weight: form.weight || null,
          cost_making_charge: form.cost_making_charge || null,
          selling_making_charge: form.selling_making_charge || null,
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
      title={product ? t("edit") : t("add")}
      description={t("sheetHint")}
      error={general(save.error, PRODUCT_FIELDS)}
      saving={save.isPending}
      canSave={canEdit}
      onSubmit={submit}
    >
      <fieldset disabled={!canEdit} className="flex flex-col gap-4">
        <Field label={t("code")} error={field(save.error, "code")} hint={t("codeHint")} required>
          {(props) => <Input {...props} dir="ltr" value={form.code} onChange={(e) => set({ code: e.target.value })} />}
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
        <Field label={t("group")} error={field(save.error, "group")} required>
          {(props) => (
            <Choice
              id={props.id}
              invalid={props["aria-invalid"]}
              describedBy={props["aria-describedby"]}
              value={form.group}
              onChange={(group) => set({ group })}
              options={groupOptions}
              disabled={!canEdit}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t("metal")} error={field(save.error, "metal")} required>
            {(props) => (
              <Choice
                id={props.id}
                invalid={props["aria-invalid"]}
                describedBy={props["aria-describedby"]}
                value={form.metal}
                onChange={(metal) => set({ metal, karat: "" })}
                options={METALS.map((value) => ({ value, label: t(`metals.${value}`) }))}
                disabled={!canEdit}
              />
            )}
          </Field>
          <Field label={t("karat")} error={field(save.error, "karat")} required>
            {(props) => (
              <Choice
                id={props.id}
                invalid={props["aria-invalid"]}
                describedBy={props["aria-describedby"]}
                value={form.karat}
                onChange={(karat) => set({ karat })}
                options={karatOptions}
                disabled={!canEdit}
              />
            )}
          </Field>
        </div>
        <Field label={t("weight")} error={field(save.error, "weight")} hint={t("weightHint")} required>
          {(props) => (
            <Input
              {...props}
              dir="ltr"
              inputMode="decimal"
              className="w-40 tabular-nums"
              value={form.weight}
              onChange={(e) => set({ weight: decimalInput(e.target.value, 3) })}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t("costMaking")} error={field(save.error, "cost_making_charge")} required>
            {(props) => (
              <Input
                {...props}
                dir="ltr"
                inputMode="decimal"
                className="tabular-nums"
                value={form.cost_making_charge}
                onChange={(e) => set({ cost_making_charge: decimalInput(e.target.value, 2) })}
              />
            )}
          </Field>
          <Field label={t("sellingMaking")} error={field(save.error, "selling_making_charge")} required>
            {(props) => (
              <Input
                {...props}
                dir="ltr"
                inputMode="decimal"
                className="tabular-nums"
                value={form.selling_making_charge}
                onChange={(e) => set({ selling_making_charge: decimalInput(e.target.value, 2) })}
              />
            )}
          </Field>
        </div>
        <p className="text-xs text-muted-foreground">{t("makingHint")}</p>
        <ActiveSwitch
          checked={form.is_active}
          onChange={(is_active) => set({ is_active })}
          label={tc("shown")}
          hint={t("hiddenHint")}
        />
      </fieldset>
    </RecordSheet>
  );
}

function GroupSheet({ group, onClose }: { group: ProductGroup | null; onClose: () => void }) {
  const t = useTranslations("products");
  const tc = useTranslations("common");
  const { field, general } = useErrorText();
  const save = useSaveRecord<ProductGroup>("/product-groups", ["/products"]);
  const [form, setForm] = useState({
    name_en: group?.name_en ?? "",
    name_ar: group?.name_ar ?? "",
    is_active: group?.is_active ?? true,
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  function submit() {
    save.mutate(
      { id: group?.id, body: form },
      {
        onSuccess: () => {
          toast.success(t("groupSaved"));
          onClose();
        },
      },
    );
  }

  return (
    <RecordSheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={group ? t("editGroup") : t("addGroup")}
      error={general(save.error, ["name_en", "name_ar", "is_active"])}
      saving={save.isPending}
      onSubmit={submit}
    >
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
        label={tc("shown")}
        hint={t("groupHiddenHint")}
      />
    </RecordSheet>
  );
}

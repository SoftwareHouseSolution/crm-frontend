// The shapes the API returns (backend */api.py). Amounts are decimal strings (D-14).

export type Names = { name_en: string; name_ar: string };

export type Company = {
  id: number;
  name: string;
  role: Names;
  branch: Names | null;
  last_used_at: string | null;
};

export type CompanySettings = {
  default_language: "en" | "ar";
  phone_region: string;
  karats: Record<string, string[]>;
};

export type Me = {
  user: { id: number; username: string; first_name: string; last_name: string };
  companies: Company[];
  active_company: number | null;
  company_settings: CompanySettings | null;
  /** action code -> data scope ("" for an action without records) */
  permissions: Record<string, string>;
};

export type Branch = Names & {
  id: number;
  code: string;
  is_active: boolean;
  updated_at: string;
};

export type ActionInfo = { code: string; label: string; area: string; scoped: boolean };

export type Role = Names & {
  id: number;
  is_active: boolean;
  permissions: Record<string, string>;
  updated_at: string;
};

export type LookupType = {
  code: string;
  label: string;
  area: string;
  parent: string | null;
  flags: { code: string; label: string; default: boolean }[];
};

export type LookupValue = Names & {
  id: number;
  type: string;
  code: string;
  parent: number | null;
  order: number;
  is_active: boolean;
  flags: Record<string, boolean>;
  updated_at: string;
};

export type Department = Names & {
  id: number;
  branch: number | null;
  is_active: boolean;
  updated_at: string;
};

export type StaffKind = "sales" | "driver" | "employee";

export type StaffMember = Names & {
  id: number;
  kind: StaffKind;
  branch: number | null;
  department: number | null;
  phone: string;
  email: string;
  start_date: string | null;
  note: string;
  membership: number | null;
  login: string | null;
  is_active: boolean;
  updated_at: string;
};

export type ProductGroup = Names & { id: number; is_active: boolean; updated_at: string };

export type Product = Names & {
  id: number;
  code: string;
  group: number;
  metal: "gold" | "silver";
  karat: string;
  weight: string;
  cost_making_charge: string;
  selling_making_charge: string;
  is_active: boolean;
  updated_at: string;
};

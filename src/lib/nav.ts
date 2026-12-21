import {
  Building2,
  Contact,
  Gem,
  ListTree,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

// The sidebar is built from the user's permissions (UI_PLAN S-2.1): an entry shows only when
// the user holds its action. The server checks again on every request.
export type NavItem = { key: string; href: string; action: string; icon: LucideIcon };

export const ADMIN_NAV: NavItem[] = [
  { key: "branches", href: "/admin/branches", action: "branches.view", icon: Building2 },
  { key: "users", href: "/admin/users", action: "roles.view", icon: Users },
  { key: "roles", href: "/admin/roles", action: "roles.view", icon: ShieldCheck },
  { key: "lookups", href: "/admin/lookups", action: "lookups.view", icon: ListTree },
  { key: "staff", href: "/admin/staff", action: "staff.view", icon: Contact },
  { key: "products", href: "/admin/products", action: "catalog.view", icon: Gem },
];

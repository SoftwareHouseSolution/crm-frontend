"use client";

import { Building, Check, ChevronsUpDown, Home, Languages, LogOut, KeyRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";

import { ChangePasswordDialog } from "@/components/app/change-password";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LOCALE_COOKIE, type Locale } from "@/i18n/locales";
import { api } from "@/lib/api";
import { ADMIN_NAV } from "@/lib/nav";
import { useCan, useMe, useName } from "@/lib/session";
import type { Me } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The signed-in layout (UI_PLAN S-2.1): an icon rail on the start side, a top bar, and the
 * page. Before showing anything it checks the session: no session goes to the login page, no
 * active company goes to the company chooser. */
export function AppShell({ children }: { children: ReactNode }) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const { data: me, isPending, error } = useMe();
  const t = useTranslations("shell");

  const needsLogin = !isPending && !error && me === null;
  const needsCompany = me != null && me.active_company === null && me.companies.length > 0;

  useEffect(() => {
    if (needsLogin) {
      router.replace(`/${locale}/login?next=${encodeURIComponent(pathname)}`);
    } else if (needsCompany) {
      router.replace(`/${locale}/choose-company`);
    }
  }, [needsLogin, needsCompany, locale, pathname, router]);

  if (error) {
    return (
      <CenteredMessage title={t("unavailableTitle")} hint={t("unavailableHint")}>
        <Button variant="outline" onClick={() => window.location.reload()}>
          {t("reload")}
        </Button>
      </CenteredMessage>
    );
  }
  if (isPending || needsLogin || needsCompany || !me) return <ShellSkeleton />;
  if (me.companies.length === 0) {
    return (
      <CenteredMessage title={t("noCompanyTitle")} hint={t("noCompanyHint")}>
        <LogOutButton />
      </CenteredMessage>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Rail />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar me={me} />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

function Rail() {
  const locale = useLocale();
  const pathname = usePathname();
  const can = useCan();
  const t = useTranslations("nav");
  const items = ADMIN_NAV.filter((item) => can(item.action));
  const entries = [{ key: "home", href: "", icon: Home }, ...items];

  return (
    <nav
      aria-label={t("label")}
      className="sticky top-0 flex h-screen w-16 shrink-0 flex-col items-center gap-1 border-e bg-sidebar py-3"
    >
      <div
        className="mb-3 flex size-9 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground"
        aria-hidden
      >
        CRM
      </div>
      {entries.map((item) => {
        const href = `/${locale}${item.href}`;
        const active = item.href === "" ? pathname === href : pathname.startsWith(href);
        const Icon = item.icon;
        return (
          <Tooltip key={item.key}>
            <TooltipTrigger asChild>
              <Link
                href={href}
                aria-label={t(item.key)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex size-10 items-center justify-center rounded-lg text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  active && "bg-sidebar-accent text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-[18px]" aria-hidden />
              </Link>
            </TooltipTrigger>
            <TooltipContent side={locale === "ar" ? "left" : "right"}>{t(item.key)}</TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}

function TopBar({ me }: { me: Me }) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/95 px-4 backdrop-blur">
      <CompanySwitcher me={me} />
      <div className="flex items-center gap-1">
        <LanguageSwitch />
        <UserMenu me={me} />
      </div>
    </header>
  );
}

function CompanySwitcher({ me }: { me: Me }) {
  const t = useTranslations("shell");
  const name = useName();
  const locale = useLocale();
  const active = me.companies.find((c) => c.id === me.active_company);
  const [switching, setSwitching] = useState(false);

  async function choose(company: number) {
    if (company === me.active_company) return;
    setSwitching(true);
    try {
      await api("/auth/company", { method: "POST", body: { company } });
    } finally {
      // A full reload drops every cached list of the previous company.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load on purpose: it drops the previous session's cached data
      window.location.assign(`/${locale}`);
    }
  }

  if (me.companies.length < 2) {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <Building className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="truncate text-sm font-medium">{active?.name}</span>
        {active && <span className="truncate text-sm text-muted-foreground">{name(active.role)}</span>}
      </div>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="min-w-0 gap-2" disabled={switching} aria-label={t("switchCompany")}>
          <Building className="text-muted-foreground" aria-hidden />
          <span className="truncate">{active?.name}</span>
          <ChevronsUpDown className="text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>{t("companies")}</DropdownMenuLabel>
        {me.companies.map((company) => (
          <DropdownMenuItem key={company.id} onSelect={() => choose(company.id)}>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate">{company.name}</span>
              <span className="truncate text-xs text-muted-foreground">{name(company.role)}</span>
            </div>
            {company.id === me.active_company && <Check aria-hidden />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Switches between English and Arabic, keeping the page (UI_PLAN S-1.1). */
export function LanguageSwitch() {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const t = useTranslations("shell");
  const other: Locale = locale === "ar" ? "en" : "ar";

  function change() {
    document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`;
    const rest = pathname.replace(/^\/(en|ar)(?=\/|$)/, "");
    // The language sets the page direction on <html>, so the whole page is loaded again.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- the new language needs a new <html dir>
    window.location.assign(`/${other}${rest}${window.location.search}`);
  }

  return (
    <Button variant="ghost" size="sm" onClick={change} lang={other} aria-label={t("language")}>
      <Languages aria-hidden />
      {other === "ar" ? "العربية" : "English"}
    </Button>
  );
}

function UserMenu({ me }: { me: Me }) {
  const t = useTranslations("shell");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const fullName = [me.user.first_name, me.user.last_name].filter(Boolean).join(" ");
  const initials = (fullName || me.user.username).slice(0, 2).toUpperCase();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t("account")}>
            <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-medium">
              {initials}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="flex flex-col">
            <span className="truncate">{fullName || me.user.username}</span>
            <span className="truncate text-xs font-normal text-muted-foreground" dir="ltr">
              {me.user.username}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setPasswordOpen(true)}>
            <KeyRound aria-hidden />
            {t("changePassword")}
          </DropdownMenuItem>
          <LogOutItem />
        </DropdownMenuContent>
      </DropdownMenu>
      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} />
    </>
  );
}

async function logOut(locale: string) {
  try {
    await api("/auth/logout", { method: "POST" });
  } finally {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load on purpose: nothing of the session stays in memory
    window.location.assign(`/${locale}/login`);
  }
}

function LogOutItem() {
  const t = useTranslations("shell");
  const locale = useLocale();
  return (
    <DropdownMenuItem onSelect={() => logOut(locale)}>
      <LogOut aria-hidden />
      {t("logOut")}
    </DropdownMenuItem>
  );
}

export function LogOutButton() {
  const t = useTranslations("shell");
  const locale = useLocale();
  return (
    <Button variant="outline" onClick={() => logOut(locale)}>
      <LogOut aria-hidden />
      {t("logOut")}
    </Button>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-screen" aria-busy="true">
      <div className="w-16 border-e bg-sidebar" />
      <div className="flex flex-1 flex-col">
        <div className="h-14 border-b" />
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-6">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
    </div>
  );
}

export function CenteredMessage({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="flex max-w-sm flex-col items-start gap-3">
        <h1 className="text-lg font-semibold">{title}</h1>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        {children}
      </div>
    </div>
  );
}

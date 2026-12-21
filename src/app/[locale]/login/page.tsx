"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type FormEvent } from "react";

import { Field } from "@/components/app/field";
import { LanguageSwitch } from "@/components/app/shell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { useErrorText } from "@/lib/errors";
import { ME_KEY, useMe } from "@/lib/session";
import type { Me } from "@/lib/types";

/** S-1.1 Login. One message for a wrong username or password (R-34), and a lockout message
 * after too many failures. */
export default function LoginPage() {
  const t = useTranslations("login");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { text } = useErrorText();
  const { data: me } = useMe();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  function destination(payload: Me) {
    if (payload.active_company === null && payload.companies.length > 0) {
      return `/${locale}/choose-company`;
    }
    const next = new URLSearchParams(window.location.search).get("next");
    // Only a path of this site, never another origin.
    return next && next.startsWith(`/${locale}`) && !next.startsWith("//") ? next : `/${locale}`;
  }

  // Someone already signed in has nothing to do here.
  useEffect(() => {
    if (me) router.replace(destination(me));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  const login = useMutation({
    mutationFn: () => api<Me>("/auth/login", { method: "POST", body: { username, password } }),
    onSuccess: (payload) => {
      queryClient.setQueryData(ME_KEY, payload);
      router.replace(destination(payload));
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    login.mutate();
  }

  const error = login.error;
  const message =
    error instanceof ApiError ? text(error.code() ?? error.code("username")) : error ? text("network") : undefined;

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground lg:flex">
        <div className="flex size-10 items-center justify-center rounded-lg border border-primary-foreground/30 text-sm font-semibold">
          CRM
        </div>
        <div className="flex max-w-sm flex-col gap-3">
          <p className="text-2xl leading-snug font-semibold">{t("panelTitle")}</p>
          <p className="text-sm text-primary-foreground/70">{t("panelHint")}</p>
        </div>
      </aside>
      <main className="flex flex-col">
        <div className="flex justify-end p-4">
          <LanguageSwitch />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16">
          <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-5" noValidate>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
              <p className="text-sm text-muted-foreground">{t("hint")}</p>
            </div>
            {message && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            )}
            <Field label={t("username")}>
              {(props) => (
                <Input
                  {...props}
                  dir="ltr"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoFocus
                />
              )}
            </Field>
            <Field label={t("password")}>
              {(props) => (
                <Input
                  {...props}
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              )}
            </Field>
            <Button
              type="submit"
              size="lg"
              disabled={login.isPending || !username || !password}
            >
              {login.isPending ? t("signingIn") : t("submit")}
            </Button>
            <p className="text-xs text-muted-foreground">{t("forgot")}</p>
          </form>
        </div>
      </main>
    </div>
  );
}

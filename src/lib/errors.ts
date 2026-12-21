"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

import { ApiError } from "./api";

/** Turns an API error into messages in the interface language. */
export function useErrorText() {
  const t = useTranslations("errors");

  const text = useCallback(
    (code: string | undefined, fallback?: string) => {
      // A code with a translation under "errors" is shown in the interface language;
      // any other code falls back to the server's own message.
      if (code && t.has(code)) return t(code);
      return fallback ?? t("unexpected");
    },
    [t],
  );

  /** The message of one field, or undefined when the field has no error. */
  const field = useCallback(
    (error: unknown, name: string): string | undefined => {
      if (!(error instanceof ApiError)) return undefined;
      const codes = error.codes[name];
      if (codes === undefined) return undefined;
      const code = Array.isArray(codes) ? codes[0] : codes;
      return text(code, error.messages(name)[0]);
    },
    [text],
  );

  /** The message of the whole request: its detail, or the first field without a form input. */
  const general = useCallback(
    (error: unknown, shownFields: readonly string[] = []): string | undefined => {
      if (!error) return undefined;
      if (!(error instanceof ApiError)) return text("network");
      if (error.status >= 500) return text(undefined);
      const other = Object.keys(error.codes).find(
        (name) => name !== "detail" && !shownFields.includes(name),
      );
      if (other) return field(error, other);
      if (error.codes.detail !== undefined) return field(error, "detail");
      return shownFields.some((name) => error.codes[name] !== undefined)
        ? undefined
        : text(undefined);
    },
    [field, text],
  );

  return { field, general, text };
}

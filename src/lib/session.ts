"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useCallback } from "react";

import type { Locale } from "@/i18n/locales";

import { api, ApiError } from "./api";
import type { Me, Names } from "./types";

export const ME_KEY = ["me"] as const;

/** The logged-in user, their companies and permissions. ``null`` when logged out. */
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async (): Promise<Me | null> => {
      try {
        return await api<Me>("/auth/me");
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          return null;
        }
        throw error;
      }
    },
    staleTime: 60_000,
  });
}

export function useRefreshMe() {
  const client = useQueryClient();
  return useCallback(() => client.invalidateQueries({ queryKey: ME_KEY }), [client]);
}

/** Whether the user may use ``action`` in the active company (the server decides; this only
 * hides what the server would refuse). */
export function useCan() {
  const { data } = useMe();
  return useCallback((action: string) => Boolean(data && action in data.permissions), [data]);
}

/** A record's name in the interface language. */
export function useName() {
  const locale = useLocale() as Locale;
  return useCallback(
    (record: Names | null | undefined) =>
      record ? (locale === "ar" ? record.name_ar : record.name_en) : "",
    [locale],
  );
}

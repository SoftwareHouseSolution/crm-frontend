"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "./api";

type Query = Record<string, string | number | boolean | undefined | null>;

export function useApiQuery<T>(path: string, query?: Query, enabled = true) {
  return useQuery({
    queryKey: [path, query ?? {}],
    queryFn: () => api<T>(path, { query }),
    enabled,
  });
}

/** Saves a record: POST ``base`` for a new one, PATCH ``base/<id>`` for an existing one. Then
 * refreshes every list under ``base`` and the paths in ``alsoRefresh``. */
export function useSaveRecord<T>(base: string, alsoRefresh: string[] = []) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: Record<string, unknown> }) =>
      id === undefined
        ? api<T>(base, { method: "POST", body })
        : api<T>(`${base}/${id}`, { method: "PATCH", body }),
    onSuccess: () =>
      Promise.all(
        [base, ...alsoRefresh].map((path) =>
          client.invalidateQueries({
            predicate: (q) => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith(path),
          }),
        ),
      ),
  });
}

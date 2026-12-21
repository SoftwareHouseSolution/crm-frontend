// The browser talks only to this origin; Next forwards /api/* to Django (P-04).
// The session cookie authenticates; every unsafe request carries the CSRF token (D-05).

export type ErrorCodes = Record<string, string[] | string>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly data: Record<string, unknown>,
  ) {
    super(`API error ${status}`);
  }

  /** The stable code of each message, by field ("detail" for the whole request). */
  get codes(): ErrorCodes {
    const codes = this.data.codes;
    return codes && typeof codes === "object" ? (codes as ErrorCodes) : {};
  }

  /** The server's own messages, by field: the fallback when a code has no translation. */
  messages(field: string): string[] {
    const value = this.data[field];
    if (Array.isArray(value)) return value.map(String);
    return typeof value === "string" ? [value] : [];
  }

  /** The first code of a field, or of the whole request. */
  code(field = "detail"): string | undefined {
    const value = this.codes[field];
    return Array.isArray(value) ? value[0] : value;
  }
}

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const found = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.slice(name.length + 1)) : undefined;
}

async function ensureCsrfCookie(): Promise<void> {
  if (readCookie("csrftoken")) return;
  await fetch("/api/v1/auth/csrf", { credentials: "same-origin" });
}

type Query = Record<string, string | number | boolean | undefined | null>;

export function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; query?: Query } = {},
): Promise<T> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = {
    Accept: "application/json",
    // The interface language, so the server's own messages match it where it has them.
    "Accept-Language": document.documentElement.lang || "en",
  };
  if (method !== "GET") {
    // The token changes at login, so it is read from the cookie on every request.
    await ensureCsrfCookie();
    headers["X-CSRFToken"] = readCookie("csrftoken") ?? "";
  }
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(withQuery(`/api/v1${path}`, options.query), {
    method,
    headers,
    credentials: "same-origin",
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data as Record<string, unknown>);
  return data as T;
}

export type Page<T> = { results: T[]; count: number; page: number; page_size: number };

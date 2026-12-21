"use client";

import { useEffect, useState } from "react";

type Health =
  | { state: "loading" }
  | { state: "ok" }
  | { state: "degraded" }
  | { state: "unreachable" };

// Asks Django through the /api rewrite on every visit, so the page shows the live state and
// never a snapshot taken at build time.
export function HealthStatus() {
  const [health, setHealth] = useState<Health>({ state: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/health", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (response.ok) {
          setHealth({ state: "ok" });
        } else if (response.status === 503) {
          setHealth({ state: "degraded" });
        } else {
          setHealth({ state: "unreachable" });
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setHealth({ state: "unreachable" });
      });
    return () => controller.abort();
  }, []);

  const view = {
    loading: { dot: "bg-zinc-400", text: "Checking the API…" },
    ok: { dot: "bg-green-600", text: "API and database are up." },
    degraded: { dot: "bg-amber-500", text: "The API is up, but it can't reach the database." },
    unreachable: { dot: "bg-red-600", text: "The API can't be reached. Is Django running on port 8000?" },
  }[health.state];

  return (
    <p className="flex items-center gap-2 text-sm" role="status" aria-live="polite">
      <span className={`inline-block size-2 rounded-full ${view.dot}`} aria-hidden="true" />
      {view.text}
    </p>
  );
}

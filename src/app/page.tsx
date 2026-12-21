import { HealthStatus } from "./health-status";

// Phase 0 placeholder: proves the frontend can reach the API. The real sign-in and app shell
// arrive in Phase 2, together with the Arabic and English translations (P-05).
export default function Home() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-center gap-3 p-8">
      <h1 className="text-2xl font-semibold">CRM</h1>
      <HealthStatus />
    </main>
  );
}

# CRM frontend

The Next.js 16 frontend of the multi-tenant CRM. The Django backend is a separate repository.

Read [AGENTS.md](AGENTS.md) before writing code here. Next.js 16 differs from older versions, and its guides are in `node_modules/next/dist/docs/`.

## What you need

- Node.js 24 and npm
- The backend running on `http://localhost:8000`. See the backend repository's README.

## Run

```bash
npm ci
npm run dev                         # http://localhost:3000
```

Sign in at http://localhost:3000. For a local company to try, run the backend's `seed_demo` command (see its README).

The interface is in English (`/en`) and Arabic (`/ar`, right to left). Texts live in `src/messages/en.json` and `src/messages/ar.json`; both files must have the same keys. Errors from the API are translated by their code, under `errors`.

Requests to `/api/*` are forwarded to the backend at `http://localhost:8000`. If the backend runs somewhere else, copy `.env.example` to `.env.local` and set `BACKEND_ORIGIN`.

## Checks

These are the same checks CI runs (`.github/workflows/ci.yml`):

```bash
npm run lint
npm run typecheck
npm run build
```

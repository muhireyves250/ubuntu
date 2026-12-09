# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
pnpm dev        # start dev server
pnpm build      # production build
pnpm start      # serve production build
pnpm lint       # run ESLint
pnpm test       # run unit and component tests (Vitest, Testing Library, MSW)
```

Tests sit beside the code as `*.test.ts(x)`. Fake the API with MSW (`src/test/server.ts`).

## Stack

- **Next.js 16.2.9** with the App Router — **read `node_modules/next/dist/docs/` before writing any Next.js code** (AGENTS.md requirement; APIs may differ from training data)
- **React 19.2.4**
- **Tailwind CSS v4** via `@tailwindcss/postcss` — config is in `postcss.config.mjs`, not `tailwind.config.*`
- **TypeScript** (strict mode, path alias `@/*` → `src/*`)
- **pnpm** (`pnpm-workspace.yaml` present; use pnpm, not npm/yarn/bun)

## Architecture

Web client for the UbuntuMed antenatal-care API. The API address comes from `NEXT_PUBLIC_API_URL` (`src/lib/api/client.ts`).

- `src/app/` — App Router pages: `login`, `forgot-password`, `reset-password`, and `dashboard/` with one folder per role (`nurse`, `lab`, `gynecologist`, `hospital-admin`, `chw`, `pharmacy`) plus shared `settings`. `dashboard/layout.tsx` holds the shared shell.
- `src/lib/api/client.ts` — `apiFetch`: bearer token, unwraps the API's `{ data }` envelope, throws `ApiError`; a 401 on an authenticated call clears the session and returns to `/login`.
- `src/lib/<area>/` (`patients`, `lab`, `reports`, `locations`, `auth`, …) — typed API modules (`*-api.ts`) with their React Query hooks. `query-client.ts` and `query-provider.tsx` set up TanStack Query.
- `src/components/` — UI by area: `dashboard`, `patients`, `lab`, `auth`; `role-guard.tsx` wraps role pages.
- Auth and roles: `src/lib/auth/` — `auth-context.tsx` keeps the session in `sessionStorage` (`session-storage.ts`); `role-routes.ts` maps each role to its dashboard path and its display name (`ROLE_LABEL`); `use-idle-sign-out.ts` signs out after the user's idle preference. A role opening another role's page is redirected to its own dashboard.
- No-engine-wording rule: nothing the app shows may say "AI", "rules", "model", "algorithm" or "machine learning". The risk colour is "the system's assessment". Enforced by `src/lib/no-engine-wording.test.ts` using `src/test/engine-wording.ts`.
- `user-manual/` — public GitBook manual (`.gitbook.yaml`); `src/lib/user-manual.test.ts` guards it (chapters present, no private details, same wording rule). `pnpm manual:screenshots` runs `scripts/manual-screenshots.mjs`.
- Developer docs live in the private API repo (`pnpm docs` there), never in this repo.

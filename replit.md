# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health` (full path: `/api/health`)
- Depends on: `@workspace/db`, `@workspace/api-zod`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.

## Authentication

Google OAuth 2.0 (passport-google-oauth20 + express-session + connect-pg-simple).

- Backend: `artifacts/api-server/src/lib/auth.ts` (passport setup + Google strategy)
- Routes: `artifacts/api-server/src/routes/auth.ts` (`/api/auth/google`, `/api/auth/callback/google`, `/api/auth/user`, `/api/auth/logout`)
- Sessions stored in PostgreSQL (`session` table, auto-created by connect-pg-simple)
- Secrets required: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`
- Login match: Google email → staff record `email` field
- Initial setup: `/setup` page (no auth required) to assign Google emails to staff records
- Frontend: `auth` object in `AppDataContext` (`user`, `isLoading`, `login()`, `logout()`)

## Perf App (`artifacts/perf-app`)

React + Vite SPA. Key architecture:
- `src/lib/app-context.tsx` — `AppDataProvider` wraps app; provides `staff`, `criteria`, `auth`
- `src/pages/Login.tsx` — Google sign-in button
- `src/pages/Dashboard.tsx` — split into `Dashboard` (auth guard) + `DashboardContent` (all hooks)
- `src/pages/Setup.tsx` — one-time page at `/setup` to assign emails to staff, no auth required
- Admin panel (requires manager login): Admin > People tab has email field per employee
- Staff/criteria data: stored in `perf_data` table under `personId: "system"`
- SheetJS (xlsx ^0.18.5) for Excel export in TeamMatrix

## Bonus Tab

Quarterly bonus scores with contributions, comments, and AI-suggested scores.

- Data stored in `perf_data` table: `dataType: "bonus"`, per-person
- Structure: `Record<"Q1"|"Q2"|"Q3"|"Q4", { score, comment, contributions[] }>`
- API routes: `GET/PUT /api/bonus/:personId`, `POST /api/bonus/:personId/suggest` (AI)
- AI suggestion uses Anthropic to analyse IF/BH scores, goals, and 1:1 transcripts for the quarter
- Component: `artifacts/perf-app/src/components/tracker/BonusTab.tsx`
- Hooks: `useBonus`, `useSaveBonusMutation` in `use-perf-data.ts`
- Props from Dashboard: `scores`, `goals`, `meetings`, `ifItems`, `bhItems`, `selP`

## Slack Integration

Monthly automated reminders via Replit Slack connector.

- Client: `artifacts/api-server/src/lib/slack.ts` — uses `getUncachableSlackClient()` pattern from Replit connector
- Reminders: `artifacts/api-server/src/lib/reminders.ts` — scheduler checks every minute, sends on configured day at 9AM
- Routes: `artifacts/api-server/src/routes/slack.ts` — `GET/POST /api/slack/config`, `GET /api/slack/channels`, `POST /api/slack/test`
- Config stored in `perf_data` table: `personId: "system"`, `dataType: "slack_config"`
- Admin UI: `artifacts/perf-app/src/components/admin/SlackTab.tsx` — toggle, channel picker, day selector, test button

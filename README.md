# Kyra — Performance & Insights

A full-stack performance management web app for managing CSM and Campaign Manager staff, monthly performance scoring, goals, 1:1 meetings, AI-generated employee insights, and quarterly bonus reviews.

## Features

- **Monthly Performance Scoring** — 1–4 scale across role-specific Impact Factors and Conduct (Behaviour) criteria
- **Goals Management** — Track progress, status, and outcomes per person
- **1:1 Meetings** — Capture transcripts and notes from manager check-ins
- **AI Employee Profiles** — Anthropic-powered summaries based on scores, goals, and meeting history
- **Team Performance Matrix** — Cross-team comparison with Excel export
- **Bonus Tab** — Quarterly bonus scores, contributions, manager comments, and AI-suggested scores with rationale
- **Admin Console** — Manage staff, criteria, Google sign-in, and Slack reminder settings
- **Slack Reminders** — Monthly automated reminders to channels or DMs to managers

## Project Structure

This is a pnpm monorepo with three artifacts:

```
artifacts/
├── api-server/        # Express + Drizzle + PostgreSQL backend
├── perf-app/          # React + Vite frontend (the main app)
└── mockup-sandbox/    # Component preview sandbox (dev only)
```

## Tech Stack

- **Frontend**: React, Vite, TanStack Query, Tailwind, Recharts
- **Backend**: Express, Drizzle ORM, PostgreSQL, connect-pg-simple sessions
- **Auth**: Google OAuth (OIDC)
- **AI**: Anthropic Claude (via Replit AI Integrations)
- **Notifications**: Slack (via Replit connector)
- **Export**: SheetJS (xlsx)

## Running Locally

```bash
pnpm install
```

Workflows are pre-configured — start them from the Replit workflow panel, or run individually:

```bash
pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/perf-app run dev
```

## Environment Variables

Required (set via Replit Secrets):

- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — Express session signing secret
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — Google OAuth credentials
- `AI_INTEGRATIONS_ANTHROPIC_API_KEY`, `AI_INTEGRATIONS_ANTHROPIC_BASE_URL` — Anthropic via Replit AI Integrations
- Slack — connected via Replit Slack connector (no env var needed)

## Deployment

Published via Replit Deployments. Production OAuth callback:
`https://<your-domain>/api/auth/callback/google`

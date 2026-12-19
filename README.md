# LendLoop

> Borrow what you need. Lend what you don't.

Neighborhood tool-lending board with automated request notifications and daily overdue reminders.

## Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Authentication:** Clerk (`@clerk/nextjs`)
- **Database & Backend:** Convex (`convex`) with RBAC enforced inside Convex functions and HTTP endpoints
- **Automation:** Self-hosted `n8n` via Docker Compose (`n8n/workflows/*.json`)
- **Testing:** Vitest

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Clerk and Convex keys, plus a generated 64-char hex secret for `N8N_WEBHOOK_SECRET`.

3. **Start Convex dev server & Next.js app:**
   ```bash
   npx convex dev
   npm run dev
   ```

4. **Start local n8n via Docker Compose:**
   ```bash
   docker compose up -d
   ```
   Open `http://localhost:5678`, import the 3 workflows from `n8n/workflows/`:
   - `01-request-notification.json`
   - `02-overdue-reminders.json`
   - `03-error-handler.json`

5. **Run unit & security tests:**
   ```bash
   npm test
   npm run typecheck
   ```

## Architecture & Security Decisions

- **Data Minimization on Public `/`:** `tools.listPublic` uses a minimal projection (`{ id, name, category }`) so unauthenticated visitors never receive `ownerId`, emails, or loan history.
- **Server-Side RBAC in Convex:** Every query and mutation verifies `ctx.auth.getUserIdentity()`. `user` can mutate only their own listings and loans involving their own tools; `admin` can remove any listing, view all loans, and mark `Trusted Lender`.
- **Bidirectional HMAC-SHA256 Signing:** Convex -> n8n and n8n -> Convex HTTP Actions (`GET /api/overdue-loans`, `POST /api/reminder-writeback`) sign `${timestamp}.${rawBody}` with `N8N_WEBHOOK_SECRET` and reject signatures with >5 minute clock skew.
- **Idempotent Write-Backs:** Daily overdue reminders compute `overdue:<loanId>:<YYYY-MM-DD>` and check `automationEvents.by_idempotencyKey` before inserting.
- **No Hardcoded Secrets:** Exported n8n workflows read `$env.N8N_WEBHOOK_SECRET` and `$env.LENDLOOP_CONVEX_HTTP_URL`.

## What I Would Change for Production

1. **Secret Rotation & Managed Secrets:** Store `N8N_WEBHOOK_SECRET` and Clerk/Convex keys in a managed secret manager with scheduled rotation rather than static `.env` files.
2. **Real Notification Transport + Dead-Letter Alerting:** Wire `01-request-notification` and `02-overdue-reminders` to verified transactional email/Slack providers and route `03-error-handler` to PagerDuty/Slack alerts.
3. **Pagination & Rate Limiting:** Add cursor pagination to `tools.listAll` / `loans.listAllLoans` and per-user rate limiting on borrow requests.
4. **End-to-End CI Pipeline:** Run Vitest, TypeScript checks, and Playwright E2E tests against an ephemeral Convex preview deployment on every PR.

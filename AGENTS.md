<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes - APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` - verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Dompetin - Agent Instructions

## Project Context

Dompetin is a personal finance web app for students, interns (PKL), and young adults on limited or irregular income: multi-account transaction tracking, budgets, savings goals, and **Survival Mode** (daily spending limit, safe-to-spend, money runway until next income). Users choose monthly allowance, PKL/internship, monthly salary, or irregular income context in Settings. Solo-developer project; modular monolith; financial correctness is the top priority.

## Source of Truth

| File | Authority |
|------|-----------|
| `PRD.md` | Product requirements, behavior, financial domain rules (§15 is normative), MVP scope |
| `DESIGN.md` | Visual identity, design tokens, component specs, layouts |
| `AGENTS.md` | Engineering standards, workflow, agent behavior (this file) |
| `PROMPT.md` | Standard implementation workflow / task entry point |

Conflict order: PRD behavior > DESIGN visuals > this file's defaults. If implementation contradicts a doc, investigate and resolve - do not silently rewrite requirements because code is easier.

## Stack & Environment (verified facts)

- Next.js **16.4.6** (App Router), React 19.3, TypeScript strict, Tailwind CSS 4 (`@theme` tokens in `app/globals.css`).
- **Package manager: bun** (`bun.lock` present). Use `bun add`, `bun run`, `bunx`. Do not create npm/pnpm/yarn lockfiles.
- Next 16 specifics: **`proxy.ts`, not `middleware.ts`**; `cacheComponents` + `partialPrefetching` are enabled - every session-gated page and layout must separately `export const instant = false` (documented opt-out for blocking auth routes). The layout export does not disable instant-navigation validation for descendant pages, which otherwise produces validation errors during auth/onboarding redirects and uncached session reads. Read the bundled docs in `node_modules/next/dist/docs/` before using any Next API you "remember".
- Lint: `react-hooks/static-components` forbids creating components during render (`const Icon = getIcon(...)`); use the module-level `DynamicIcon` from `lib/icons.ts` for dynamic icon names.
- Planned (add only when the milestone needs it): PostgreSQL + Prisma, Zod, React Hook Form, Recharts, date-fns (+ `@date-fns/tz`), Vitest, Playwright, TanStack Table (only for the P1 transactions table). Evaluate necessity before adding any dependency; no redundant packages.
- **Auth decision (2026-11-23, PRD §19 fallback clause): Better Auth** (`better-auth`, Prisma adapter, database sessions). Auth.js v5 beta declares Next 16 support but its Credentials provider does not support database sessions, which FR-AUTH-002 requires. Passwords: bcrypt cost 12 via custom hasher (argon2 native module avoided on Windows/bun). Auth tables: `AuthSession`, `AuthAccount`, `Verification`; `User.emailVerified`/`image` added; `User.passwordHash` removed (hash lives in `AuthAccount.password`). Session cookie: `better-auth.session_token`; auth API at `/api/auth/*`; `proxy.ts` does optimistic cookie checks only.
- **Profile photos (2026-11-27):** `/profile` owns name/email/photo; Settings owns app preferences. Clicking or tapping the avatar opens the file picker and uploads a valid selection immediately. Show a pencil overlay on hover/keyboard focus and persistently on touch devices; do not add separate photo save/remove controls. `User.image` stores a versioned `/api/profile/photo` URL. Photos live in a private Cloudflare R2 bucket, accessed with `@aws-sdk/client-s3`; `sharp` validates and converts JPEG/PNG/WebP to metadata-free 256×256 WebP (2 MiB and 16 MP input limits). Downloads require the owner's session. Better Auth cannot set photo references through signup/update APIs. Uploads require the four `R2_*` variables in `.env.example`; `R2_BUCKET` is accepted as an alias for `R2_BUCKET_NAME`. Without storage configuration, the UI keeps the default icon and explains that uploads are unavailable. Uploads are limited to five per user per minute in memory (single-instance limit).
- **File lifecycle (2026-11-27):** `lib/storage/r2.ts` exposes generic object operations. `lib/storage/files.ts` handles replacement/removal for any validated file type. New objects have unique immutable keys and a persisted one-hour upload cleanup job. Successful replacements atomically update the owning record, cancel the new object's cleanup and enqueue the old object's deletion, then attempt deletion immediately. `FileDeletion` jobs survive restarts and account deletion; failed deletion retries with backoff (one minute to one hour). Authenticated app responses run a bounded cleanup batch via `after`; `bun run storage:cleanup` supports scheduled cleanup without app traffic. R2 calls stay outside DB transactions. Feature services own authorization and may only retire unreferenced keys. Existing untracked objects need explicit reconciliation.
- **Self-hosted scope (2026-11-27):** Application-level JSON backup and restore were removed by product decision, including their Settings menu and API. Do not reintroduce this feature unless requested. Server Actions allow 3 MiB requests to accommodate 2 MiB photos plus multipart overhead.
- **Interface languages (2026-11-28):** Indonesian (`id`) and English (`en`) ship now. `User.language` is separate from number/date `locale`, currency and timezone. The additive migration fills existing users with `en` and changes the new-row default to `id`. `lib/i18n/id.ts` pairs complete English message keys with Indonesian translations, checked through `MessageKey` and placeholder parity tests. Server components use request-cached `getLanguage`/`getTranslations`; client components use the root `LanguageProvider`. The root renders `<html lang>` on the server and exports `instant = false` because language resolution reads session/cookies. Login and registration use Server Component page wrappers with their own `instant = false`. Account language wins over the `dompetin.language` cookie; login syncs this cookie. Anonymous users default to `id`; language selection saves through a validated Server Action. Translate application errors at action boundaries, keeping financial domain calculations language-independent. New default categories follow signup language; never translate stored user names or notes on language changes. No localization dependency or language-prefixed URLs. Deploy with `bunx prisma migrate deploy`, then `bunx prisma generate` and restart the app; on Windows stop the app before regenerating the client. Rollback can restore the previous app while retaining the additive column and language data; do not drop the column as part of an application rollback.
- **Auth form controls (2026-11-28):** Login and registration share `components/ui/password-input.tsx` for an accessible show/hide eye button. Language selection appears only during onboarding and in Settings → App preferences.
- **Public landing (2026-11-29):** `/` is public for anonymous and signed-in visitors. The authenticated Home route is `/dashboard`; login/onboarding redirects, app wordmarks, mobile Home navigation and dashboard period controls all target it. `proxy.ts` only exempts the exact public paths `/`, `/login` and `/register`; authenticated layouts and services still validate sessions. Landing demonstrations live in `lib/landing/demo.ts`, are visibly labeled, and reuse the financial domain functions. `PRODUCT.md` summarizes product context for design tooling; PRD.md remains normative.
- **Survival mode contexts (2026-11-29):** Settings stores one of monthly allowance, PKL/internship, monthly salary, or irregular income in `User.survivalMode`. The selection changes labels only; all contexts use the existing financial formulas. `/pkl` remains the route.

## Architecture

```
app/                  routes, layouts, server components, server actions (co-located actions.ts)
lib/db/               Prisma client + schema
lib/domain/           PURE financial logic: money, balances, budgets, goals, pkl, currency, dates
lib/services/         application services (server-only): ownership checks, transactions, orchestration
lib/validation/       Zod schemas shared client/server
lib/i18n/             typed UI messages, language resolution, action error localization
lib/storage/          R2 object access, reusable file replacement/removal, durable cleanup
components/ui/        design-system primitives (DESIGN.md §35)
components/<feature>/ feature composition
```

- Server components by default; `"use client"` only for interactivity (forms, dialogs, charts, nav).
- Mutations via server actions; route handlers only for file exports/downloads.
- **Every financial formula lives once in `lib/domain/`** - never in components, never duplicated. UI calls domain functions/services.
- Business logic stays out of presentation components; components receive computed view data.

## Engineering Rules

- TypeScript strict; no `any` (use `unknown` + narrowing); no non-null assertions to silence errors.
- Reusable focused components; no premature abstractions; three similar lines beat a wrong helper.
- Validate all inputs server-side with Zod; client validation is UX only.
- Keep dependencies minimal; no microservices, no unrelated refactors, no half-finished features.
- Never use mock/hardcoded data as production data. Dev-only fixtures must be clearly isolated.
- Never silently ignore errors; never claim completion without running verification; never bypass tests.
- Do not overwrite existing user changes; inspect before editing.

## Financial Safety Rules (non-negotiable)

- Money = **integer minor units (`bigint`)** + currency. IDR exponent 0, USD exponent 2. **No floating-point money arithmetic anywhere.** Convert to Number only at the display-formatting boundary (`Intl.NumberFormat`).
- Amounts stored unsigned; direction from transaction type. Refunds = negative EXPENSE (PRD §15.4).
- Balances are **derived from the ledger** (PRD §15.2) - never add a stored balance column.
- Transfers: single row, source + destination; never counted as income/expense/budget spend (PRD §15.3).
- Never mix currencies without stored-rate conversion; missing rate → "N/A", never an invented rate (PRD §15.9).
- Never silently change amounts, invent records, or double-count (recurring/bill idempotency via unique indexes, PRD §15.11–15.12).
- Multi-record financial mutations run in `prisma.$transaction`.
- Every query/mutation scoped by session `userId`; never trust client-supplied IDs (PRD §19–20).
- Every domain formula has unit tests; edge cases in PRD §28 are test cases, not suggestions.

## Design Rules

- Follow `DESIGN.md` exactly: tokens from `@theme`, no inline hex, borders 2/3px solid ink, **solid offset shadows only** (no blur/glow), radius from the scale, 4px spacing grid.
- Fonts: Space Grotesk (display/numbers) + DM Sans (body). **No Inter.**
- **No gradients** (the budget over-limit stripe pattern in DESIGN.md §27 is the single sanctioned pattern exception), no glassmorphism, no generic SaaS look.
- Lucide icons only; **no emoji as UI icons**.
- Status = icon + label + color, never color alone. Tap targets ≥ 44×44px. AA contrast. Reduced-motion support.
- Responsive: mobile is a redesign (bottom nav + FAB + sheets), not a shrunk desktop. No horizontal overflow at 360px.

## Workflow (every task)

1. Read this file. 2. Read relevant PRD sections (behavior + §15 rules + acceptance criteria). 3. Read relevant DESIGN sections. 4. Read the relevant Next.js bundled docs for any API you'll use. 5. Inspect existing code; understand before changing. 6. Plan the smallest correct change. 7. Implement. 8. Run checks. 9. Fix regressions. 10. Report.

Large tasks: break into milestones with acceptance criteria (PRD §31 M1–M5 for MVP); one milestone at a time; no unrelated features in parallel. Stay inside the requested scope and the current phase's priority (P0 before P1).

## Verification

Run what applies, with bun:

- `bunx tsc --noEmit` - types
- `bun run lint` - lint
- `bunx vitest run` - unit/integration (once configured)
- `bun run build` - build
- `bunx playwright test` - E2E (once configured)
- UI changes: run `bun run dev` and exercise the feature in a browser (golden path + edge cases + 360px viewport) before reporting done. If you cannot test the UI, say so explicitly.

Report: what changed, files changed, tests executed **with real results**, known limitations, remaining work. **Never fabricate test results.** Financial changes require the relevant domain tests to pass - no exceptions for "simple" changes.

## Documentation

Keep PRD/DESIGN/AGENTS/PROMPT synchronized with major architectural or behavioral changes. Record consequential decisions (e.g., auth fallback) in this file. Secrets never appear in code, git, logs, errors, or docs - `.env` only, `.env.example` placeholders.

# Dompetin - Product Requirements Document (PRD)

Version: 1.0 · Date: 2026-11-23 · Status: Approved for implementation
Companion documents: [DESIGN.md](DESIGN.md) (visual/UX), [AGENTS.md](AGENTS.md) (engineering rules), [PROMPT.md](PROMPT.md) (agent workflow).

---

## 1. Product Overview

Dompetin is a personal finance management web application for individuals with limited, fixed, or irregular income — students, interns (PKL), first-job earners, and young adults living away from home. It records income, expenses, and transfers across multiple accounts (cash, bank, e-wallet), enforces budgets, tracks savings goals, and answers the question that generic expense trackers ignore: **"How much can I safely spend today, and will my money last until my next income?"**

The signature feature, **Survival Mode**, computes a daily spending limit, safe-to-spend amount, and money runway from real account data, reserved funds, and upcoming obligations. Users choose the context that fits them: monthly allowance, PKL/internship, monthly salary, or irregular income.

## 2. Product Vision

A personal financial control center that a student can open on a cheap phone, record an expense in under 10 seconds, and immediately know whether they are on track to survive the month. Financial clarity over feature count. Accuracy over decoration.

## 3. Product Goals

- G1: Record a typical expense in ≤ 3 interactions (open quick-add → amount + category → save).
- G2: Account balances always equal initial balance plus the transaction ledger - never drift.
- G3: A user can state their safe-to-spend amount for today within 5 seconds of opening the app.
- G4: Every displayed number is derived from real database records via documented formulas.
- G5: Data ownership through authenticated access and explicit account deletion on the self-hosted deployment.
- G6: Fully usable on a 360px-wide mobile screen and on desktop.

## 4. Non-Goals

- Not a bookkeeping/accounting suite (no double-entry journals, no invoicing, no tax filing).
- Not an investment portfolio manager.
- Not a shared/household finance app (single-user ownership only).
- No bank integrations, automatic imports, receipt OCR, or AI assistant in scope (see §31, P3).
- No real-time exchange-rate feeds (manual rates only, see §15.9).
- No native mobile apps; responsive web only.

## 5. Target Users

- Students and PKL/internship students living away from home on a fixed allowance.
- Young adults managing their own living expenses on a salary.
- Anyone with limited or irregular income who needs money to last until the next payday.

Primary context: Indonesia (IDR, `id-ID`), secondary: English/USD (`en-US`). Mobile-first usage, desktop for review and reporting.

## 6. User Personas

**Rani - PKL student.** 19, interns in another city. Receives Rp1.500.000 from parents on the 1st plus Rp800.000 internship stipend on the 25th. Pays kos (rent) monthly, eats out daily. Fear: running out of money on day 22. Needs: daily limit, runway, bill awareness. Device: mid-range Android.

**Bagas - first-job graduate.** 23, salary Rp4.500.000 on the 28th. Split money across bank + two e-wallets. Wants a laptop by March. Needs: category budgets, savings goal progress, monthly analytics. Devices: phone + laptop.

**Sari - freelance irregular income.** 25, income varies monthly. Needs: cash-flow visibility, average-spending baselines, emergency fund separation. Device: phone.

## 7. User Problems

| # | Problem | Addressed by |
|---|---------|--------------|
| P-1 | "I don't know where my money is" (cash + bank + e-wallets) | Accounts, total balance |
| P-2 | "I forget to record expenses" | Quick-add, defaults, `N` shortcut |
| P-3 | "I overspend mid-month without noticing" | Budgets, thresholds, dashboard |
| P-4 | "I don't know what I can spend today" | Survival Mode daily limit, safe-to-spend |
| P-5 | "Will I survive until my next allowance?" | Money runway, depletion date |
| P-6 | "My savings keep getting raided" | Goals as reserved funds, excluded from available |
| P-7 | "I forget rent/internet is due" | Bills, recurring reminders |
| P-8 | "Moving money between wallets inflates my 'income'" | Transfer accounting (§15.3) |
| P-9 | "I can't leave the app" | CSV export (P1) |

## 8. Product Principles

1. Financial accuracy > visual presentation.
2. Transaction recording must be fast and frictionless.
3. Understandable without financial expertise.
4. No information overload; hierarchy over density.
5. Every feature solves a real personal-finance problem.
6. Dashboards must be actionable, not decorative.
7. Users can always see where money is and how numbers are derived (each computed figure has an explainable breakdown).
8. Data ownership and privacy respected.
9. Works on desktop and mobile.
10. Never silently modify, invent, or misrepresent financial data.
11. Financial calculations are deterministic, centralized, and unit-tested.
12. Maintainable by a solo developer: modular monolith, minimal dependencies.

## 9. User Journeys

**J1 - First run.** Sign up → onboarding asks base currency (default IDR), timezone (default `Asia/Jakarta`), first account with initial balance, next income date + amount (optional) → default categories seeded → dashboard shows real balance and empty-state guidance → user records first expense via quick-add.

**J2 - Daily expense.** Open app (mobile) → tap `+` → amount keypad, category chips (last-used preselected), account defaults to default account, date defaults to today → Save → dashboard and budgets update immediately.

**J3 - Mid-month check.** Open dashboard → see budget progress at 82% (warning) → open Survival Mode → daily limit Rp35.000, runway 11 days vs 12 days to allowance (at-risk) → user reduces discretionary spending.

**J4 - Payday.** Allowance arrives → record income (or confirm recurring occurrence) → PKL recalculates with new balance and next income date → savings contribution recorded against "Emergency fund" goal.

**J5 - Wallet shuffle.** Move Rp200.000 from bank to e-wallet → single transfer form (from, to, amount) → both balances update, net worth unchanged, income/expense totals unchanged.

**J6 - Retired.** Application-level JSON backup and restore were removed for the self-hosted deployment.

## 10. Functional Requirements

IDs are stable; acceptance criteria in §14 reference them. Priority: **P0** = MVP, **P1** = Phase 2, **P2** = Phase 3, **P3** = future/optional (§31).

### Public Landing - FR-LAND

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-LAND-001 | P0 | `/` is a public landing page for anonymous and signed-in visitors. Lead with safe daily spending and Survival Mode, then explain accounts, budgets, savings goals, setup and FAQ. Label demonstration data explicitly and calculate financial examples through the shared domain functions. |
| FR-LAND-002 | P0 | Anonymous visitors can register or log in. Signed-in visitors can open `/dashboard`. Keep the authenticated dashboard at `/dashboard`, including Home navigation, period controls and post-login/onboarding redirects. Landing copy supports Indonesian and English through the existing language system. |

### Authentication - FR-AUTH

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-AUTH-001 | P0 | Email + password registration and login. Both forms mask passwords by default and provide an accessible eye button to show or hide the entered password without submitting. Passwords hashed with argon2id (or bcrypt cost ≥ 12 if argon2 unavailable). Min password length 8. Registration shows an unchecked requirement indicator for non-empty passwords below 8 characters and a checked indicator from 8 characters onward; empty input hides the indicator. |
| FR-AUTH-002 | P0 | Session-based auth via Auth.js with database sessions (Prisma adapter). Secure, httpOnly, sameSite=lax cookies. Session lifetime 30 days, rolling. |
| FR-AUTH-003 | P0 | The landing page `/`, `/login` and `/register` are public. All authenticated app routes, including `/dashboard`, require a session; unauthenticated requests redirect to `/login`. |
| FR-AUTH-004 | P0 | Logout invalidates the server-side session. |
| FR-AUTH-005 | P1 | Password change (requires current password). Password reset via email is P2 (requires email infrastructure). |
| FR-AUTH-006 | P0 | On first login, seed default categories (§15.10) and run onboarding (J1). |

### Home - FR-DASH

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-DASH-001 | P0 | Show total balance across active accounts, in base currency (per-currency breakdown when conversion unavailable, §15.9). |
| FR-DASH-002 | P0 | Show period income, period expenses, and net cash flow for a selectable period (default: current calendar month; presets: this month, last month, last 30 days, custom range). |
| FR-DASH-003 | P0 | Spending breakdown by category for the selected period (top 6 + "Other" aggregate), derived per §15.5. |
| FR-DASH-004 | P0 | 5 most recent transactions with link to full history. |
| FR-DASH-005 | P0 | Budget progress summary: overall monthly budget + up to 3 highest-utilization category budgets. |
| FR-DASH-006 | P0 | Savings goals overview: up to 3 active goals by priority with progress. |
| FR-DASH-007 | P0 | Survival Mode summary card: safe-to-spend today, daily limit, days to next income, selected context; links to `/pkl`. Shows setup prompt when next-income date is unset. |
| FR-DASH-008 | P1 | Upcoming bills (next 14 days) and financial insights (rule-based, §15.13). |
| FR-DASH-009 | P0 | All figures derived from database via domain modules; no hardcoded financial values. Empty states per §25. |

### Transactions - FR-TRANS

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-TRANS-001 | P0 | Create income, expense, and transfer transactions with fields per §17.2. Amount entered in major units, stored in minor units (§15.1). |
| FR-TRANS-002 | P0 | Edit any transaction; balances and all derived figures reflect the edit immediately (derived balances, §15.2). |
| FR-TRANS-003 | P0 | Delete a transaction with confirmation; deletion is permanent (hard delete) and recomputes derived figures. Linked bill payments/recurring references are handled per §15.11–15.12. |
| FR-TRANS-004 | P0 | Transaction detail view showing all fields and derived context (account, category, linked records). |
| FR-TRANS-005 | P0 | List with filters: date range, category, account, type; text search over description/merchant; sort by date (default desc) and amount; cursor pagination, page size 25. |
| FR-TRANS-006 | P0 | Quick-add: single dialog/sheet reachable from every page via `+` button (mobile FAB) and keyboard `N` (desktop, ignored when focus is in an input/textarea/contenteditable/select or open dialog). Defaults: type=expense, date=today (user tz), account=default account, category=last used expense category. Amount + Save is sufficient to record. |
| FR-TRANS-007 | P0 | Refunds: expense with negative amount, optionally linked to an original expense (§15.4). |
| FR-TRANS-008 | P1 | TanStack Table on desktop transactions page: column sorting, multi-filter, column visibility. |
| FR-TRANS-009 | P0 | Transfers per §15.3: source ≠ destination, both owned by user; MVP restricts to same-currency pairs. |

### Accounts - FR-ACC

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-ACC-001 | P0 | Create account: name, type (cash/bank/e-wallet/savings/other), currency (IDR/USD), initial balance, optional color/icon. |
| FR-ACC-002 | P0 | Edit name/type/color/icon. Currency is immutable after creation. Initial balance editable only via an explicit "adjust initial balance" action. |
| FR-ACC-003 | P0 | Archive/unarchive account. Archived accounts: excluded from dashboard totals, Survival Mode calculations, and default selectors; history preserved and viewable; cannot receive new transactions until unarchived. Archiving the default account requires choosing a replacement. |
| FR-ACC-004 | P0 | Balance = derived per §15.2. Account page shows balance, period in/out, and transaction history. |
| FR-ACC-005 | P0 | Exactly one default account per user; used by quick-add. |
| FR-ACC-006 | P0 | Hard delete only when the account has zero transactions; otherwise archive is offered. |

### Categories - FR-CAT

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-CAT-001 | P0 | Seed defaults on signup (§15.10); each has kind (income/expense), Lucide icon name, color token. |
| FR-CAT-002 | P0 | Create/edit custom categories: name (unique per user per kind), kind, icon, color. |
| FR-CAT-003 | P0 | Archive category: hidden from pickers, historical transactions and analytics unchanged. |
| FR-CAT-004 | P0 | Delete only when unreferenced by any transaction, budget, recurring rule, or bill. When referenced, UI offers archive or explicit reassignment to another category of the same kind (reassignment updates transactions in one DB transaction). Never orphan or delete historical data implicitly. |
| FR-CAT-005 | P1 | Category analytics: period total, share of spending, trend vs previous period. |

### Budgets - FR-BUD

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-BUD-001 | P0 | Overall monthly budget: one per calendar month, amount in base currency. |
| FR-BUD-002 | P0 | Category monthly budgets: one per category per month; expense categories only. |
| FR-BUD-003 | P1 | Weekly budgets (overall or category, week defined by user's week-start setting). Custom start/end period budgets: P2. |
| FR-BUD-004 | P0 | Show spent, remaining, utilization %, and status per §15.6. Thresholds 75/90/100% defined once in domain constants. |
| FR-BUD-005 | P0 | Edit budget amount; delete budget (history of past months retained and viewable). |
| FR-BUD-006 | P0 | Spend computed from actual expense transactions (net of refunds), excluding transfers and income; recomputed on any transaction change (derived, never cached separately). |
| FR-BUD-007 | P0 | Uncategorized expenses count toward the overall budget only, never toward category budgets. |
| FR-BUD-008 | P3 | Rollover of unspent budget. MVP: no rollover, stated explicitly in UI copy. |

### Savings Goals - FR-SAVE

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-SAVE-001 | P0 | Create goal: name, target amount, currency (= base currency), optional deadline, priority (1–3), description. |
| FR-SAVE-002 | P0 | Goals are **logical allocations** (§15.7): contributions/withdrawals are goal ledger entries, not transactions; account balances are unaffected. |
| FR-SAVE-003 | P0 | Add contribution (> 0) and withdrawal (> 0, ≤ current amount). Both recorded with date + optional note; full entry history per goal. |
| FR-SAVE-004 | P0 | Progress = current amount / target; current amount = Σ entries (derived). Mark completed (auto-suggested at ≥ 100%, user confirms); archive goal. |
| FR-SAVE-005 | P0 | Sum of active goals' current amounts = reserved funds in PKL (§15.8). Completed/archived goals no longer reserve funds. |
| FR-SAVE-006 | P0 | Total reserved may exceed total balance; UI shows a warning, never silently clamps. |

### Survival Mode - FR-PKL

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-PKL-001 | P0 | Settings: select monthly allowance (default), PKL/internship, monthly salary, or irregular income; set next income date (required for daily limit), expected income amount (optional, informational), emergency fund amount (logical reservation, base currency), and optional user-defined daily spending baseline. |
| FR-PKL-002 | P0 | Show: total balance, reserved funds, emergency fund, upcoming bills before next income, available money, daily limit, safe-to-spend today, days remaining, average daily spend, runway days, projected depletion date, status indicator. Each figure expandable to its formula inputs (§15.8). |
| FR-PKL-003 | P0 | Daily limit and safe-to-spend per §15.8. When next income date is missing, show runway only and a setup prompt - never a fabricated limit. |
| FR-PKL-004 | P0 | Runway baseline fallback chain per §15.8; when no baseline exists, runway shows "Not enough data yet". |
| FR-PKL-005 | P0 | Status: `on-track` / `over-today` / `at-risk` / `critical` per §15.8, always with icon + label, never color alone. |
| FR-PKL-006 | P1 | Weekly spending limit = daily limit × 7 shown as secondary guidance; living-expense summary (housing + bills + food totals for the month). |
| FR-PKL-007 | P0 | Persist selected Survival Mode context on the user profile and show it in mode settings and summaries. Context changes labels only; every context uses the same financial formulas. |

### Recurring Transactions - FR-REC

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-REC-001 | P1 | Create rule: type (income/expense), amount (fixed) or "variable" (amount entered at confirmation), category, account, frequency (daily/weekly/monthly/yearly), start date, optional end date, active/paused. |
| FR-REC-002 | P1 | Due occurrences computed on read from the rule; shown in a "Due & upcoming" list and on the calendar (P2). Month-end clamping: monthly rules on day 29–31 fire on the last day of shorter months. |
| FR-REC-003 | P1 | **Confirm mode only in MVP of this feature**: user confirms a due occurrence → creates a real transaction atomically. Unique constraint `(recurringRuleId, occurrenceDate)` prevents duplicates. |
| FR-REC-004 | P1 | Editing a rule affects future occurrences only; past generated transactions are untouched. Pausing stops new occurrences from being listed as due. |
| FR-REC-005 | P2 | Auto-post mode (opt-in per rule) using the same uniqueness guarantee; generated transactions are flagged and reviewable. |
| FR-REC-006 | P1 | Reminders: due occurrences surfaced in-app (dashboard/badge). Push/email notifications: P3. |

### Analytics - FR-ANL

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-ANL-001 | P1 | Income vs expenses per month (bar), spending trend (daily/weekly line), category breakdown (bar/donut), monthly comparison, net cash flow, savings rate (§15.8), average daily/weekly spend, largest transactions (top 5). All via the same domain selectors as the dashboard. |
| FR-ANL-002 | P2 | Budget utilization history; account balance trend (reconstructed from ledger). |
| FR-ANL-003 | P1 | Period selector (month presets + custom range); empty states per §25. |

### Calendar - FR-CAL

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-CAL-001 | P2 | Month grid with per-day markers: expense total, income total, bill due, recurring due. Markers use icon/shape + text, not color alone. |
| FR-CAL-002 | P2 | Select a day → day panel lists transactions, bills, and scheduled occurrences; quick-add pre-fills the selected date. |

### Bills - FR-BILL

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-BILL-001 | P1 | Create bill: title, amount, currency, due date, optional category/account, notes, optional recurrence (creates a linked recurring rule). |
| FR-BILL-002 | P1 | Status derived: `upcoming` / `due` / `overdue` / `paid`. List upcoming (next 30 days) and overdue. |
| FR-BILL-003 | P1 | Mark as paid: either link an existing transaction or create the expense transaction atomically; exactly one payment record per bill occurrence (`unique(billId, dueDate)`); marking paid twice is a no-op. Unmarking deletes the payment record and, if the transaction was created by the payment, offers to delete it explicitly. |
| FR-BILL-004 | P1 | Payment history per bill. Unpaid bills due on/before next income date feed PKL upcoming-bills deduction (§15.8). |

### Debts - FR-DEBT

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-DEBT-001 | P2 | Track debts owed by user and owed to user: person/entity, principal, currency, optional due date, notes. Remaining = principal − Σ payments (derived). |
| FR-DEBT-002 | P2 | Record partial/full payments with date + note. Optionally link/create an actual transaction (expense when repaying own debt; income when collecting) - atomic and idempotent like bills. Debt records themselves never affect account balances. |
| FR-DEBT-003 | P2 | Status: open / settled / archived; settled auto-suggested at remaining = 0. |

### Reports & Data - FR-RPT

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-RPT-001 | P1 | Reports page: filterable transaction report (date range/month/year, account, category, type) with totals. |
| FR-RPT-002 | P1 | CSV export of the filtered report (UTF-8, header row, amounts in major units with currency column, ISO dates). |
| FR-RPT-003 | P2 | XLSX export; PDF summary report. |
| FR-RPT-004 | - | Retired: application-level JSON backup is outside the self-hosted product scope. |
| FR-RPT-005 | - | Retired: application-level JSON restore is outside the self-hosted product scope. |

### Settings - FR-SET

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-SET-001 | P0 | Personal profile at `/profile`: name, email and optional profile photo. App preferences remain in Settings: base currency (IDR/USD), locale (`id-ID`/`en-US`), timezone (IANA, default `Asia/Jakarta`), date format, number format follows locale, week start (Mon/Sun). |
| FR-SET-002 | P0 | Default account; Survival Mode settings (FR-PKL-001); budget threshold display (read-only defaults; editing P2). |
| FR-SET-003 | P0 | Theme: light (default) / dark neo-brutalism. |
| FR-SET-004 | P0 | Account management: change password (P1), delete account with typed confirmation (deletes all user data). CSV export belongs to Reports (P1). |
| FR-SET-005 | P0 | Interface language: Bahasa Indonesia (`id`) and English (`en`), independent of number/date locale, currency and timezone. New users and anonymous sessions default to Indonesian. Existing users retain English until they change it. Provide a language selector during onboarding and in Settings → App preferences, not on login or registration. Store signed-in preferences on the account and anonymous preferences in a one-year cookie; account preference wins after login and across devices. Translate all shipped UI strings, statuses, accessibility labels, help, action feedback and validation errors. Notification preferences remain P2. |
| FR-SET-006 | P0 | Profile access: clickable avatar at the top right of every authenticated app page on mobile; avatar and name in the desktop sidebar footer. Use a default user icon when no photo is available. Users replace their photo by clicking or tapping the avatar; selecting a valid file uploads it automatically, without separate save/remove controls. Accept non-animated JPEG/PNG/WebP up to 2 MiB and 16 megapixels; normalize to 256×256 WebP without source metadata. Store photos in a private Cloudflare R2 bucket and authorize every download by session ownership. After committing a replacement, immediately delete the previous object. File removal and account deletion also retire stored photos. Persist failed cleanup and interrupted-upload cleanup for retry across restarts, using a reusable file lifecycle shared by future features. Disable uploads with a clear message when storage is unconfigured. |

### Currency - FR-CUR

| ID | Pri | Requirement |
|----|-----|-------------|
| FR-CUR-001 | P0 | IDR and USD supported. Every account, transaction, budget, goal, bill, debt carries an explicit currency. Locale-aware formatting via `Intl.NumberFormat` (§15.1); formatting locale independent of currency. |
| FR-CUR-002 | P0 | Base-currency aggregation uses stored manual exchange rates (§15.9). Missing rate → converted total shown as "N/A" with per-currency subtotals; never an invented rate. |
| FR-CUR-003 | P2 | Cross-currency transfers with user-entered rate and destination amount, stored on the transaction (historical rate preserved). |

## 11. Feature Descriptions (UX behavior)

Visual specifications live in DESIGN.md; this section fixes behavior.

- **Landing** (`/`): public product introduction led by daily spending guidance, labeled product demonstrations, feature explanations, setup steps, FAQ and registration/login links. Signed-in users see a dashboard action.
- **Home** (`/dashboard`, Indonesian: **Beranda**): period selector in header; hero row = total balance + Survival Mode safe-to-spend; second row = income/expense/net; then category breakdown, budgets, goals, recent transactions. Every card links to its feature page.
- **Transactions** (`/transactions`): filter bar + search; desktop table / mobile card list; row click → detail sheet; `+`/`N` → quick-add. Type segmented control (Expense / Income / Transfer) inside the form; transfer form swaps category for destination account.
- **Accounts** (`/accounts`): card grid with balance per account; archived section collapsed; account detail = balance header + history.
- **Budgets** (`/budgets`): month selector; overall budget hero card; category budget cards with progress bars and status chips; past months browsable.
- **Goals** (`/goals`): goal cards with progress, contribute/withdraw actions opening a small form; goal detail shows entry history.
- **Survival Mode** (`/pkl`): selected income context, status banner, big daily-limit number, "where this number comes from" expandable breakdown listing every input, runway card with depletion date, and settings shortcut.
- **Analytics** (`/analytics`, P1): period selector; chart grid; each chart has a data table fallback for screen readers.
- **Calendar** (`/calendar`, P2): month grid + day panel.
- **Bills** (`/bills`, P1): upcoming/overdue/paid tabs; mark-paid flow with "link existing / create transaction" choice.
- **Debts** (`/debts`, P2): two tabs (I owe / Owed to me); payment flow like bills.
- **Reports** (`/reports`, P1): filters + totals + export buttons.
- **Settings** (`/settings`): collapsible menu sections per FR-SET, initially closed with only one section open at a time. Closing a section preserves unsaved form values. Direct links such as `#pkl` and `#rates` open the matching section.
- **Profile** (`/profile`): clickable avatar with a pencil overlay and automatic photo upload, name and email form, and logout. Profile edits do not change app preferences or financial records.

## 12. Feature Priorities

Framework: **P0** critical for MVP · **P1** important (Phase 2) · **P2** useful (Phase 3) · **P3** future/optional. Rationale in §31. Not everything is P0: the MVP is what a solo developer can ship and rely on across common income cycles.

## 13. User Stories (representative)

- As Rani, I want to record lunch in two taps so I actually keep tracking. (FR-TRANS-006)
- As Rani, I want to see "Rp35.000 safe today" so I can decide about ordering coffee. (FR-PKL-002)
- As Rani, I want the app to subtract my kos rent due on the 28th from what I can spend. (FR-BILL-004, FR-PKL-002)
- As Bagas, I want a Rp500.000 food budget that warns me at 90%. (FR-BUD-004)
- As Bagas, I want my laptop fund to be untouchable in daily-limit math. (FR-SAVE-005)
- As Bagas, I want moving money from bank to GoPay to not count as spending. (FR-TRANS-009)
- As Sari, I want a runway estimate even with irregular income. (FR-PKL-004)
- As any user, I want a refund to reduce my food spending, not appear as income. (FR-TRANS-007)

## 14. Acceptance Criteria (testable)

- **AC-01 (FR-TRANS-001, §15.1):** Creating an expense of Rp12.500 stores `amountMinor = 12500`, `type = EXPENSE`, `currency = IDR` (amounts stored unsigned; direction comes from type - sign is applied by the domain layer, never stored). Creating $12.50 stores `amountMinor = 1250`. Rejects amount = 0, negative input (except refund flow), > 2 decimal places for USD, any decimals for IDR.
- **AC-02 (FR-ACC-004, §15.2):** Account with initial 100.000 (IDR minor 100000), income 50000, expense 20000, transfer-out 10000, transfer-in 5000 → balance = 125000 minor. Editing the expense to 30000 → balance = 115000 everywhere (dashboard, account, PKL) without manual refresh after revalidation.
- **AC-03 (FR-TRANS-009, §15.3):** A→B transfer of 100000 minor: A −100000, B +100000, total balance unchanged, period income unchanged, period expenses unchanged, budget spend unchanged. Source = destination rejected server-side.
- **AC-04 (FR-BUD-006, §15.6):** Food budget 500000 minor; expenses 200000 + 200000, refund −50000, transfer 100000 → spent = 350000, utilization 70%, status `on-track`. Deleting one 200000 expense → spent = 150000. An expense dated outside the month never counts.
- **AC-05 (FR-BUD-004):** Utilization exactly 75% → `warning`; 90% → `high`; 100% → `over`. Thresholds read from one constants module (grep: no literal 0.75/75 in UI code).
- **AC-06 (FR-SAVE-003):** Withdrawal greater than current amount rejected server-side; goal current amount can never go negative. Contributions create zero transactions.
- **AC-07 (FR-PKL-002, §15.8):** Balance 1.000.000, reserved 200.000, emergency 100.000, unpaid bill 150.000 due before income, 11 days remaining → available = 550.000; daily limit = floor(550000/11) = 50000 minor (Rp50.000); spent today 20000 → safe-to-spend = 30000 minor. All inputs visible in breakdown.
- **AC-08 (FR-PKL-003):** No next income date → daily limit and safe-to-spend render "Set your next income date" prompt; runway still computed if baseline exists. Available < 0 → limit 0, status `critical`.
- **AC-09 (FR-PKL-004):** < 7 days history and no user baseline → runway "Not enough data yet". 7-day baseline: net expenses of last 7 full days ÷ 7. Baseline 0 (no spending) → runway "∞ / no recent spending", no division by zero.
- **AC-10 (FR-REC-003):** Confirming the same occurrence twice creates exactly one transaction (second attempt returns the existing one). Unique index enforced at DB level.
- **AC-11 (FR-BILL-003):** Mark-paid with "create transaction" creates 1 bill payment + 1 expense atomically; failure of either leaves neither. Re-marking paid is a no-op.
- **AC-12:** Retired with FR-RPT-004/005; Settings does not expose application-level JSON backup or restore.
- **AC-13 (FR-AUTH-003, §20):** Requesting another user's transaction ID via any server action/route → not-found error, never data. Automated test with two users required.
- **AC-14 (FR-CUR-002):** User with IDR and USD accounts and no stored USD→IDR rate: total balance shows "N/A" plus per-currency subtotals; no numeric cross-currency sum anywhere.
- **AC-15 (FR-TRANS-006):** Pressing `N` while focused in the search input types "n"; pressing `N` with body focus opens quick-add.
- **AC-16 (§22):** At 360×800 viewport: no horizontal scroll on any MVP page; bottom nav and FAB visible; quick-add usable with one thumb; tap targets ≥ 44×44px.
- **AC-17 (FR-TRANS-006 formatting, §15.1):** `formatMoney(1500000n, 'IDR', 'id-ID')` → `Rp1.500.000` and `formatMoney(150000n, 'USD', 'en-US')` → `$1,500.00`. Exact symbol spacing follows `Intl.NumberFormat` output (e.g. `id-ID` inserts a non-breaking space after `Rp`); unit tests pin the exact Intl strings for both locales.
- **AC-18 (FR-CAT-004):** Deleting a category referenced by ≥ 1 transaction is rejected; reassignment moves all references in one DB transaction and preserves totals.
- **AC-19 (FR-SET-006):** Replacing a photo uploads and commits the new reference before deleting the old object; normal completion leaves one object. Upload/persistence failure retains the previous photo and cleans the new object. Failed cleanup persists for retry after restart or account deletion. Concurrent replacement never deletes the winning photo. Interrupted uploads become eligible for cleanup after a one-hour grace period.
- **AC-20 (FR-SET-005):** A fresh browser opens Indonesian login/registration without a language selector. Onboarding and Settings → App preferences provide language selection. Choosing English during onboarding survives refresh and later login; accounts retain separate preferences. Switching language preserves money, currencies, number/date preferences, timezone and stored user text. New default category names follow the language active during signup. Both languages render all shipped pages and dialogs at 360px without horizontal overflow, hydration errors or instant-navigation errors. `<html lang>` matches the active language in the server-rendered response.

- **AC-21 (FR-LAND-001/002):** Anonymous and signed-in visitors can open `/`. Anonymous visits to `/dashboard` still redirect to login, including requests with an invalid session cookie. Login and completed onboarding lead to `/dashboard`. Home links and preset/custom period filters remain within `/dashboard`. Landing demonstrations are visibly labeled and financially consistent, FAQ disclosures work with a keyboard, and both languages fit a 360px viewport.

## 15. Financial Domain Rules (normative)

All formulas below are implemented **once** in `lib/domain/*` (pure, deterministic, unit-tested). UI and services call these modules; duplicating a formula in a component is a defect.

### 15.1 Money representation

- `Money = { minor: bigint, currency: 'IDR' | 'USD' }`. Integer **minor units** only; no floating point anywhere in storage or arithmetic.
- Currency exponents: **IDR = 0** (minor unit = 1 rupiah; sen never introduced), **USD = 2** (cents).
- DB: `amountMinor BigInt` + `currency String(3)`. Parsing user input: string → validated decimal → minor units (reject excess precision, never round silently).
- Display: `Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: exp, maximumFractionDigits: exp })` applied to `Number(minor) / 10^exp` **at the presentation boundary only**. Values beyond `Number.MAX_SAFE_INTEGER` minor units are rejected at input validation (cap: 9×10^15 minor).
- Transaction amounts are stored **unsigned**; direction comes from `type` (expense subtracts, income adds). Refunds are the single exception: stored as negative `amountMinor` with `type = EXPENSE` (§15.4).
- Rounding: only at presentation, per currency rules. Division results in domain outputs (daily limit, averages) use **floor toward zero at minor-unit precision** unless stated otherwise; the formula and rounding direction are part of each definition below.

### 15.2 Account balances (derived, never stored)

```
balance(account) = initialBalanceMinor
  + Σ income.amountMinor          where accountId = account
  − Σ expense.amountMinor         where accountId = account   (refund rows are negative → net money back)
  − Σ transfer.amountMinor        where accountId = source
  + Σ transfer.toAmountMinor      where accountId = destination
```
For MVP same-currency transfers `toAmountMinor = amountMinor`. There is **no balance column**; balances are computed by indexed aggregate queries. This makes edits/deletes automatically consistent and eliminates drift. A materialized cache may be added later only with a rebuild-from-ledger job and invariant tests.

Negative balances are **allowed** (real wallets overdraw) and surfaced with a warning indicator; never clamped.

### 15.3 Transfers

- One `Transaction` row, `type = TRANSFER`, `accountId` = source, `toAccountId` = destination, `amountMinor` in source currency. No category.
- Effects: source −amount, destination +toAmount. Excluded from: income totals, expense totals, category analytics, budget spend, savings rate, average spending.
- Net worth effect: zero for same-currency. Cross-currency (P2): user enters rate + destination amount; both stored on the row (`fxRate Decimal(20,10)`, `toAmountMinor`); converted net-worth effect uses the stored rate, never a live rate.
- Validation: source ≠ destination; both active and owned; same currency in MVP; amount > 0.

### 15.4 Refunds

- A refund is an `EXPENSE` with **negative** `amountMinor`, same category/account as the original by default, optional `refundOfId` FK to the original expense.
- Validation: amount < 0; if linked, |refund| ≤ original amount − Σ prior refunds against it; original must be an expense of the same user.
- Effects: reduces expense totals, category totals, budget spend, average spending. **Never counted as income.** Income analytics exclude refunds by construction.

### 15.5 Period aggregates

For period `[start, end]` (inclusive calendar days in the user's timezone) and a set of active accounts unless stated:
- `income(period) = Σ income.amountMinor` (base-currency converted, §15.9)
- `expenses(period) = Σ expense.amountMinor` (net of refunds)
- `netCashFlow = income − expenses`
- `categoryTotal(c) = Σ expense.amountMinor where categoryId = c` (refunds reduce; transfers never appear)
- Transactions dated outside the period never count. Archived accounts are excluded from dashboard/PKL aggregates but included in that account's own history.

### 15.6 Budgets

- `spent(budget) = Σ expense.amountMinor` (net of refunds) within the budget period, matching the budget's category - or all categories (including uncategorized) for overall budgets. Transfers and income excluded. Currency: budgets are base-currency; expenses in other currencies convert per §15.9 (missing rate → budget shows "N/A", not a wrong number).
- `remaining = amount − spent` (may be negative). `utilization = spent / amount` (amount > 0 validated).
- Status: `< 75%` on-track · `≥ 75%` warning · `≥ 90%` high · `≥ 100%` over. Constants in `lib/domain/budgets/constants.ts`.
- Edits/deletes of transactions change spend automatically (derived). Transactions outside `[start, end]` never count. Period boundaries: monthly = calendar month in user tz; weekly = week containing the anchor date per week-start setting.
- No rollover (P3). One overall + one per-category budget per period; duplicates rejected.

### 15.7 Savings goals (logical allocation model)

- A goal is an **envelope over existing money**, not a place money moves to. `currentAmount = Σ goalEntries.amountMinor` (contributions +, withdrawals −). Entries are not transactions and never touch account balances.
- `reservedFunds = Σ currentAmount of active (not completed/archived) goals`, converted to base currency.
- Withdrawing more than current amount is rejected. Contributions do not check account balance (allocation may exceed balance → warning, FR-SAVE-006).
- Moving money to a savings-type **account** is a transfer (§15.3) and is orthogonal: it changes where money sits, not how much is reserved. UI copy must explain this ("Goals reserve money in calculations; they don't move it between accounts").
- Completing/archiving a goal releases its reservation from PKL math; history retained.

### 15.8 Survival Mode formulas

All in base currency, evaluated for "today" in the user's timezone. Every function is pure and unit-tested.

```
totalBalance      = Σ balance(active accounts)                      (§15.2, converted)
reservedFunds     = Σ currentAmount(active goals)                   (§15.7)
emergencyFund     = settings.emergencyFundMinor                     (logical reservation)
upcomingBills     = Σ unpaid bills with today ≤ dueDate ≤ nextIncomeDate   (FR-BILL-004)
available         = totalBalance − reservedFunds − emergencyFund − upcomingBills

daysRemaining     = nextIncomeDate set ? max(1, calendarDays(today → nextIncomeDate)) : null
                    (income day itself counts as 1 day; past date → treated as null + "update your income date" prompt)

dailyLimit        = daysRemaining ≠ null ? floor(max(0, available) / daysRemaining) : null

spentToday        = Σ expense.amountMinor dated today (net of refunds, transfers excluded)
safeToSpendToday  = dailyLimit ≠ null ? max(0, dailyLimit − spentToday) : null
```

`safeToSpendToday` is **intentionally conservative**: `available` already reflects today's spending, and subtracting `spentToday` again prevents mid-day balance drops from re-inflating the allowance. This is documented in the breakdown UI ("today's spending is subtracted from today's allowance").

**Runway baseline** (first available wins):
1. 7-day average: net expenses over the last 7 **full** days (excluding today) ÷ 7 - requires ≥ 7 days since the user's first transaction.
2. 30-day average: same over 30 full days - requires ≥ 30 days of history.
3. User-defined daily baseline (settings).
4. None → runway unavailable ("Not enough data yet").

```
runwayDays            = baseline > 0 ? floor(max(0, available) / baseline) : (baseline = 0 ? ∞ : null)
projectedDepletionDate = runwayDays finite ? today + runwayDays : null
```

**Status** (first match wins): `critical` if available ≤ 0 · `at-risk` if daysRemaining ≠ null and runway finite and runwayDays < daysRemaining · `over-today` if dailyLimit ≠ null and spentToday > dailyLimit · else `on-track`. When runway is null, `at-risk` cannot fire; status relies on the other rules.

Edge cases: no income date → limit/safe-to-spend unavailable (never fabricated); negative available → limit 0 + critical; income date in the past → prompt to update; reserved + emergency + bills > balance → available negative → critical, breakdown shows why. Runway is labeled "estimate" in UI.

**Related metrics:** `savingsRate(period) = (income − expenses) / income` when income > 0, else null (display "-"). `averageDailySpend` = same baseline chain as runway. Weekly limit (P1) = dailyLimit × 7, labeled as guidance.

### 15.9 Multi-currency

- Every monetary record stores its own currency. **Never add amounts of different currencies directly.**
- Base-currency reporting converts via `FxRate { from, to, rate Decimal(20,10), asOfDate, source: 'manual' }`. MVP: user-entered static rates in settings; conversion uses the latest stored rate for the pair (inverse derived as 1/rate at full decimal precision). No live feeds.
- Missing rate → aggregate displays "N/A" + per-currency subtotals. Never invent, default, or hardcode a rate.
- Cross-currency transfers (P2) store the rate and both amounts on the transaction permanently (historical preservation).
- MVP simplification (documented): budgets, goals, and Survival Mode settings are base-currency; a user with mixed-currency accounts and no rates sees Survival Mode figures as "N/A" with a prompt to add a rate or use single-currency accounts.

### 15.10 Categories

Defaults seeded per user (kind, Lucide icon):
- Expense: Food & Drinks (`utensils`), Transportation (`bus`), Housing (`home`), Shopping (`shopping-bag`), Internet & Communication (`wifi`), Health (`heart-pulse`), Education (`graduation-cap`), Entertainment (`clapperboard`), Personal Care (`sparkles`), Bills (`receipt`), Travel (`plane`), Other (`shapes`).
- Income: Allowance (`hand-coins`), Salary (`banknote`), Freelance (`laptop`), Business (`store`), Gift (`gift`), Other Income (`coins`).

These names describe the English dictionary. Seed their Indonesian translations for Indonesian-language signups. Once stored, names are user-owned data: changing interface language never renames existing categories, wallets, savings goals or transaction notes.

Deletion/archival/reassignment per FR-CAT-004. Category kind must match transaction type (income transaction → income category); transfers have no category. Uncategorized (null categoryId) allowed for income/expense.

### 15.11 Recurring transactions

- Rules define a schedule; **occurrences are computed, not stored**, until confirmed. Confirming creates one transaction with `recurringRuleId` + `occurrenceDate`; DB unique index makes double-generation impossible.
- Three distinct concepts, never conflated: *scheduled occurrence* (computed, no financial effect) · *reminder* (UI surface) · *transaction* (real ledger record). Auto-post (P2) uses the same index.
- Deleting a rule never deletes generated transactions (FK `onDelete: SetNull`).

### 15.12 Bills

- A bill is an obligation, not a ledger record. It affects balances **only** through a linked/created transaction via the mark-paid flow (FR-BILL-003), guarded by `unique(billId, dueDate)`.
- Unpaid bills feed PKL's `upcomingBills`; paid bills never do (their effect is already in the balance via the transaction). This prevents double-counting.

### 15.13 Insights (P1, rule-based - no AI)

Deterministic rules over domain outputs, e.g.: category spend up > 30% vs previous period; budget projected to overspend at current pace (`spent / elapsedDays × periodDays > amount`); runway shorter than days to income; largest-transaction callout. Each insight links to the underlying data. No insight without a triggering condition.

### 15.14 Retired backup format

Application-level JSON backup and restore were removed by product decision for the self-hosted deployment. This section number remains reserved to preserve existing references.

### 15.15 Dates & timezones

- `transactionDate`, `dueDate`, budget periods: **calendar dates** (`DATE`), interpreted in the user's IANA timezone. `createdAt/updatedAt`: `timestamptz` UTC.
- "Today", month boundaries, week boundaries, day counts: computed in the user's timezone via date-fns + `Intl`/`@date-fns/tz`. Changing timezone changes period grouping, never stored amounts or dates.

### 15.16 Atomicity & consistency

- Multi-record mutations (transfer creation is single-row; bill mark-paid, category reassignment, recurring confirm-with-create, goal entry + nothing else) run in `prisma.$transaction`.
- Derived balances (§15.2) make edit/delete consistency automatic. Idempotency keys: `(recurringRuleId, occurrenceDate)`, `(billId, dueDate)`. Debt payments (P2) are explicit user actions with no auto-generation - duplicate protection comes from the payment record's own ID, not from date/amount uniqueness (two identical same-day partial payments can be legitimate).
- Optimistic UI allowed only for non-financial affordances (e.g., closing a dialog); financial figures update from server results after revalidation.

## 16. Calculation Formulas

Canonical location: §15. Index: balance §15.2 · transfers §15.3 · refunds §15.4 · period aggregates §15.5 · budget §15.6 · goals §15.7 · PKL (available, dailyLimit, safeToSpendToday, runway, depletion, status) §15.8 · savings rate §15.8 · currency conversion §15.9. Every formula has at least one unit test per §29.

## 17. Database Entities & Relationships (Prisma / PostgreSQL)

Naming: PascalCase models, camelCase fields, `@@index` on every FK and on `(userId, transactionDate)`.

### 17.1 Entity map

```
User 1─n Account, Category, Transaction, Budget, SavingsGoal, RecurringRule,
         Bill, Debt, FxRate, Session
Account 1─n Transaction (as source), Transaction (as destination, transfers)
Category 1─n Transaction, Budget, RecurringRule, Bill
Transaction n─1 Account, Category?, RecurringRule?; self-ref refundOf?
SavingsGoal 1─n GoalEntry
RecurringRule 1─n Transaction (generated)
Bill 1─n BillPayment; BillPayment n─1 Transaction?
Debt 1─n DebtPayment; DebtPayment n─1 Transaction?
```

### 17.2 Key models (fields that carry rules)

- **User**: id (cuid), email (unique), passwordHash, name, preferences (baseCurrency, locale, language (`id`/`en`), timezone, weekStart, dateFormat, theme, defaultAccountId?, nextIncomeDate?, expectedIncomeMinor?, emergencyFundMinor, dailyBaselineMinor?, onboardingCompleted). Preferences as typed columns or a validated JSON column - implementer chooses; Zod-validated either way.
- **Account**: userId, name, type enum (CASH/BANK/EWALLET/SAVINGS/OTHER), currency, initialBalanceMinor BigInt, archivedAt?, color, icon. **No balance column.**
- **Category**: userId, name, kind enum (INCOME/EXPENSE), icon (Lucide name), color (token key), archivedAt?, isDefault bool. Unique (userId, name, kind).
- **Transaction**: userId, type enum (INCOME/EXPENSE/TRANSFER), amountMinor BigInt (unsigned except refunds), currency, accountId, toAccountId? (transfers), toAmountMinor?, fxRate? Decimal(20,10), categoryId? (null for transfers), description?, merchant?, notes?, transactionDate DateTime @db.Date, refundOfId?, recurringRuleId?, occurrenceDate? @db.Date, createdAt, updatedAt. Unique (recurringRuleId, occurrenceDate). Indexes: (userId, transactionDate), (accountId, transactionDate), (categoryId, transactionDate).
- **Budget**: userId, categoryId? (null = overall), periodType enum (MONTHLY/WEEKLY/CUSTOM), anchorDate @db.Date (period start), endDate @db.Date, amountMinor BigInt, currency (= base at creation). Unique (userId, categoryId, periodType, anchorDate); because Postgres treats NULLs as distinct, overall-budget uniqueness (categoryId IS NULL) must be enforced with a **partial unique index** added in a migration.
- **SavingsGoal**: userId, name, targetMinor BigInt, currency, deadline?, priority Int (1–3), description?, status enum (ACTIVE/COMPLETED/ARCHIVED), createdAt. **GoalEntry**: goalId, amountMinor BigInt (±), entryDate @db.Date, note?, createdAt.
- **RecurringRule**: userId, type (INCOME/EXPENSE), amountMinor? (null = variable), currency, categoryId?, accountId, frequency enum (DAILY/WEEKLY/MONTHLY/YEARLY), startDate, endDate?, status (ACTIVE/PAUSED), autoPost bool default false (P2), description.
- **Bill**: userId, title, amountMinor, currency, dueDate @db.Date, categoryId?, accountId?, notes?, recurringRuleId?, createdAt. **BillPayment**: billId, dueDate @db.Date, transactionId?, paidAt, amountMinor. Unique (billId, dueDate).
- **Debt** (P2): userId, direction enum (I_OWE/OWED_TO_ME), person, principalMinor, currency, dueDate?, notes?, status. **DebtPayment**: debtId, amountMinor, paymentDate, transactionId?, note?.
- **FxRate**: userId, fromCurrency, toCurrency, rate Decimal(20,10), asOfDate @db.Date. Unique (userId, fromCurrency, toCurrency, asOfDate).
- **Session / Auth tables**: per Auth.js Prisma adapter schema.

### 17.3 Ownership

Every user-owned table has `userId` with FK `onDelete: Cascade` (except where SetNull specified). Every query filters by session userId (§20).

## 18. Data Validation

- Zod schemas in `lib/validation/*`, shared between client forms (React Hook Form resolver) and server actions. **Server validation is authoritative**; client validation is UX only.
- Money input: string → regex decimal → precision check per currency exponent → bigint minor. Reject NaN, Infinity, ≤ 0 (except refund flow), > cap, excess decimals.
- Dates: valid calendar dates; transactionDate allowed range 2000-01-01 … today + 1 year (future-dated planned entries allowed within cap).
- Enums for type/kind/status; string length caps (name 80, description 200, notes 2000, merchant 120); trim whitespace; strip control characters. No HTML rendering of user text (React escaping; never `dangerouslySetInnerHTML`).
- Cross-field: transfer source ≠ dest + currency match (MVP); refund link rules §15.4; budget uniqueness §15.6; category kind matches transaction type.

## 19. Authentication & Authorization

- Auth.js (next-auth v5) + Prisma adapter, Credentials provider, database sessions. **Compatibility gate:** before implementation, verify Auth.js works with the installed Next.js version (currently 16.4.6 - read `node_modules/next/dist/docs/` first). If a documented incompatibility blocks it, fall back to **Better Auth** (well-maintained, Prisma support) and record the decision in AGENTS.md. No other framework without justification.
- Authorization: every server action/route handler resolves the session server-side and scopes **every** query/mutation by `userId`. Client-supplied userId is never trusted. Record-level checks: fetch-by-id queries include `userId` in the `where` clause; missing → not-found (no existence leak).
- Proxy (`proxy.ts`, Next 16 convention - not `middleware.ts`) performs optimistic session-cookie checks for redirects only; real authorization always happens in the data layer.

## 20. Security Requirements

- Passwords: argon2id (fallback bcrypt ≥ 12); never logged, never returned.
- Sessions: httpOnly, Secure (prod), SameSite=Lax cookies; server-side invalidation on logout/password change.
- Server actions: Next.js built-in origin checks; all inputs Zod-validated; ownership enforced (§19).
- Rate limiting: login/register endpoints limited (in-memory token bucket per IP+email is acceptable for MVP single-instance; document limitation).
- SQL: Prisma parameterized queries only; no raw SQL with interpolation.
- Secrets: `.env` (gitignored); `.env.example` with placeholders only. No secrets in client bundles, logs, errors, or docs.
- Errors: user-facing messages generic ("Something went wrong"); details server-side only. Financial amounts/PII never logged; log record IDs and error codes.
- Headers: standard security headers (X-Content-Type-Options, Referrer-Policy, frame-ancestors) via `next.config.ts`.
- Cross-user access test (AC-13) is a release blocker.

## 21. Privacy Requirements

- Single-user data ownership; no analytics/tracking SDKs in MVP; no third-party data sharing.
- CSV export (P1) provides data portability; account deletion removes all user data (cascade) after typed confirmation.
- Minimal collection: email, name, optional user-uploaded profile photo and financial records only. No location, contacts, or device fingerprinting. Photos use private storage; source metadata is removed before upload.

## 22. Responsive Requirements

Breakpoints and layouts are normative in DESIGN.md §12–16. Requirements: 360px–2560px supported; mobile single column + bottom nav + FAB; desktop sidebar + multi-column dashboard; tables become card lists on mobile; quick-add is a bottom sheet on mobile, centered dialog on desktop; no horizontal overflow at 360px (AC-16); financial numbers never truncate (wrap or scale down to a defined minimum).

## 23. Accessibility Requirements

WCAG 2.1 AA target: contrast ≥ 4.5:1 body / 3:1 large text; full keyboard operability (visible focus ring per DESIGN.md); semantic landmarks/headings; form labels + error association (`aria-describedby`); charts have accessible data-table fallbacks; status never color-only (icon + label); tap targets ≥ 44×44px; `prefers-reduced-motion` disables non-essential motion; dialogs trap focus and restore it on close; locale-aware number announcements via `aria-label` where visual formatting is compact.

## 24. Performance Targets

- LCP < 2.5s on mid-range mobile (throttled 4G) for dashboard; CLS < 0.1; INP < 200ms.
- Server components by default; client JS budget: charts and forms only where needed; Recharts lazy-loaded.
- Transaction list: cursor pagination (25/page), indexed queries (§17.2); dashboard aggregates ≤ 6 queries, each index-backed; no N+1 (Prisma `include`/`groupBy`).
- Mutations: server action → `revalidatePath`/`revalidateTag` for affected routes; no full-page reloads.
- Build passes with no type errors; bundle regressions reviewed when adding dependencies.

## 25. Empty States

Every data surface has a designed empty state (DESIGN.md §29): dashboard (no accounts → "Add your first wallet" CTA; no transactions → quick-add CTA), transactions (no results vs no data distinguished), budgets (no budget → create CTA), goals, PKL (missing income date → setup), analytics (insufficient data), bills, debts, reports. Empty ≠ zero: "No expenses this month" (true zero) renders Rp0, not an empty state.

## 26. Loading States

Route-level `loading.tsx` skeletons matching final layout (DESIGN.md §30); inline button spinners for mutations; skeleton for charts; no layout shift when data arrives; navigations show instant feedback (active nav state).

## 27. Error States

- Form errors: field-level messages from Zod, summarized at top for screen readers.
- Server action failures: toast + preserved form input; financial mutation failure never shows success.
- Route errors: `error.tsx` boundary with retry; `not-found.tsx` for missing/foreign records (same response for both - no existence leak).
- Offline/network: mutation failure surfaced explicitly; no silent queuing of financial writes in MVP.

## 28. Edge Cases (normative answers)

| Case | Behavior |
|------|----------|
| Month with 29–31-day recurring anchor | Clamp to last day of month (§15.11) |
| Income date today | daysRemaining = 1 |
| Income date in past | Treated as unset + update prompt |
| Zero baseline spending | Runway ∞ ("no recent spending"), no div-by-zero |
| Negative available | Limit 0, status critical, breakdown explains |
| Reserved > balance | Warning, never clamped (FR-SAVE-006) |
| Negative account balance | Allowed + warning indicator (§15.2) |
| Refund > original | Rejected (§15.4) |
| Refund in later period than original | Counts in the refund's own period (documented; no retroactive restatement) |
| Deleting account with transactions | Blocked; archive offered (FR-ACC-006) |
| Deleting referenced category | Blocked; archive/reassign offered (FR-CAT-004) |
| Archived account in history | Visible in history, excluded from aggregates |
| Timezone change | Period grouping changes; stored dates/amounts unchanged |
| Base currency change | Existing budgets/goals/Survival Mode settings keep their stored currency and amounts; conversion applies per §15.9; settings UI prompts the user to review them. Never silently re-denominate. |
| Missing FX rate | "N/A" + per-currency subtotals, never invented |
| Duplicate recurring confirm / bill pay | Idempotent via unique indexes |
| Concurrent edits | Last-write-wins per record; derived balances stay consistent; no cross-record corruption (single-row mutations + transactions) |
| DST / date boundaries | Calendar-date semantics in user tz (§15.15); day counts use calendar days, not hours |

## 29. Testing Requirements

- **Unit (Vitest):** every §15 formula - money parsing/formatting (AC-01/17), balance derivation (AC-02), transfer invariants (AC-03), budget math + thresholds (AC-04/05), goal ledger (AC-06), PKL full matrix (AC-07/08/09 + edge table §28), currency conversion + missing-rate behavior (AC-14), date/timezone boundaries.
- **Integration (Vitest + test DB):** server actions with real Prisma against a test PostgreSQL - ownership isolation (AC-13), atomicity (AC-11), idempotency (AC-10), category reassignment (AC-18).
- **E2E (Playwright):** J1 onboarding, J2 quick-add (mobile viewport), J5 transfer, budget warning flow, keyboard shortcut guard (AC-15), 360px overflow check (AC-16).
- Financial domain modules: statement coverage ≥ 90% enforced in CI config. No PR merges with failing tests. Never fabricate results (AGENTS.md).

## 30. MVP Definition (P0)

Ship-ready scope: auth + onboarding · accounts (multi, archive, default) · categories (defaults + management) · transactions (CRUD, quick-add, filters/search/pagination, transfers same-currency, refunds) · dashboard · budgets (overall + category monthly, thresholds) · savings goals (logical model) · Survival Mode (full §15.8, four selectable contexts) · settings (core + Survival Mode) · IDR/USD formatting + manual FX + N/A behavior · responsive mobile/desktop · neo-brutalism design system · test suite per §29.

**MVP excludes:** recurring, bills, analytics page, calendar, debts, reports page/CSV, weekly budgets, dark theme polish beyond token swap. Indonesian and English interface switching is included by product decision on 2026-11-28. (Dashboard Survival Mode card works without bills — `upcomingBills = 0` until bills ship; formula unchanged.)

## 31. Release Phases

- **Phase 1 — MVP (P0):** §30. Target: usable daily across allowance, internship, salary, and irregular-income cycles. Milestones: M1 foundation (design tokens, auth, DB, layout) → M2 money core (accounts, categories, transactions, balances + tests) → M3 control (dashboard, budgets, goals) → M4 Survival Mode → M5 mobile/a11y hardening.
- **Phase 2 (P1):** recurring (confirm mode), bills + PKL integration, analytics page, reports + CSV, weekly budgets, password change, insights, TanStack table.
- **Phase 3 (P2):** debts, calendar, XLSX/PDF, cross-currency transfers, auto-post recurring, balance trends, custom budgets, notification preferences, password reset email.
- **Future (P3, deliberately deferred):** AI assistant, receipt OCR, live FX, bank sync/auto-import, investments, shared accounts, social, gamification, budget rollover, push notifications. **Reasoning:** each adds external dependencies, cost, or correctness risk disproportionate to the core survival-budgeting problem; solo-developer maintenance budget is the binding constraint.

## 32. Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Auth.js incompatibility with Next 16.4.6 | Blocks M1 | Compatibility gate + Better Auth fallback (§19) |
| Next 16 breaking changes vs agent training data | Wrong APIs | Mandatory read of bundled docs (AGENTS.md) |
| Float money bugs | Silent corruption | BigInt minor units + invariant tests, lint rule against float money |
| Derived-balance query cost at scale | Slow dashboard | Indexed aggregates; MVP data volumes small (≤ 10^5 rows/user); materialization path documented (§15.2) |
| Survival formula misinterpretation | User distrust | Expandable breakdown UI + pinned unit tests |
| Scope creep (12 nav items) | Never ships | Phase gates §31; MVP nav subset (DESIGN.md §17) |
| Solo-dev bus factor | Stalled project | Docs as source of truth; small milestones |

## 33. Assumptions

- A1: Single-instance deployment for MVP (in-memory rate limiting acceptable); PostgreSQL provided externally (e.g., local Docker or hosted).
- A2: Bun is the package manager (existing `bun.lock`); Next 16.4.6 / React 19.3 / Tailwind 4 baseline is kept.
- A3: Indonesian and English UI strings; Indonesian is the default for new users. Language is independent of `locale`, which controls number/date formatting (FR-SET-005).
- A4: Users enter their own data; no migration from other apps in MVP (CSV import is P3).
- A5: IDR has no fractional unit in this product (sen excluded by design).
- A6: Email delivery infrastructure not available at MVP → no email verification/reset until P2.
- A7: "PKL" = Indonesian student internship; Survival Mode also supports monthly allowance, monthly salary, and irregular-income contexts using shared formulas.
- A8: Expected income amount is informational only; it never enters balance math until recorded as a transaction.

## 34. Success Metrics

- Activation: ≥ 80% of signups create an account and ≥ 5 transactions in week 1 (measured via local, privacy-respecting aggregate counts).
- Speed: median quick-add completion < 10s (E2E-timed flow).
- Retention proxy: ≥ 15 recorded transactions/user/month among active users.
- Correctness: zero balance-invariant failures in test suite and manual ledger audits; zero cross-user access incidents.
- Survival Mode usefulness: safe-to-spend visible on dashboard first paint; user can explain the number via breakdown (usability check).

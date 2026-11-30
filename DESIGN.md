# Dompetin - Design Specification (DESIGN.md)

Version: 1.0 · Date: 2026-11-23 · Companion to [PRD.md](PRD.md). Engineering rules: [AGENTS.md](AGENTS.md).
This document is normative: implement these values, do not invent a new visual identity.

---

## 1. Design Philosophy

Dompetin looks like a **financial poster, not a SaaS dashboard**. Neo-Brutalism: raw structure made visible - thick black borders, solid offset shadows, flat bold color blocks, oversized numbers. Confidence and playfulness serve clarity: the most important number on any screen is unmistakably the biggest thing on it. Decoration never competes with financial data.

## 2. Visual Identity

Bold · raw · playful · editorial · poster-like · confident · modern · structured · high-contrast. Signature elements: yellow hero cards with 3px borders and hard shadows, chunky black display numerals, sticker-like status chips, intentional asymmetry in the dashboard grid. It must never read as a generic admin template.

## 3. Design Principles

1. Hierarchy = importance: money the user can spend is larger than money they have spent.
2. One accent color per component; black + white + one block color.
3. Structure is decoration: borders and shadows replace gradients and blur.
4. Status is always icon + label + color, never color alone.
5. Numbers are never truncated; layouts adapt to number length.
6. Every interactive element visibly reacts (press = shadow collapse).
7. Mobile is a redesign, not a shrink.

## 4. Color Palette (raw)

| Token | Hex | Use |
|-------|-----|-----|
| `ink` | `#111111` | Text, borders, shadows |
| `white` | `#FFFFFF` | Surfaces |
| `paper` | `#FFFDF5` | App background (warm off-white) |
| `yellow` | `#FFE45C` | Primary accent, hero cards, FAB, primary buttons |
| `pink` | `#FF8FB3` | Secondary accent, expenses, goals |
| `blue` | `#80CFFF` | Accent, income, info, links |
| `green` | `#A9E98A` | Positive financial states, success |
| `red` | `#FF6B6B` | Danger, over-budget, critical |
| `muted-surface` | `#F2EFE6` | Skeletons, subtle fills, table stripe |
| `muted-text` | `#57534E` | Secondary text (7:1 on white) |

All accent surfaces use **ink text** (never white text on accents). Body text: ink on paper/white (≥ 15:1). `muted-text` on paper ≥ 6.9:1. Red/green statuses always paired with icons + labels.

## 5. Semantic Color Tokens (CSS variables)

Defined in `app/globals.css` via Tailwind 4 `@theme`; components consume semantics only, never raw hex.

```css
@theme {
  --color-background: #FFFDF5;   /* page */
  --color-foreground: #111111;   /* body text */
  --color-surface: #FFFFFF;      /* cards, dialogs, inputs */
  --color-border: #111111;       /* all borders */
  --color-primary: #FFE45C;      /* primary actions, hero */
  --color-primary-foreground: #111111;
  --color-secondary: #FF8FB3;    /* secondary accent */
  --color-secondary-foreground: #111111;
  --color-accent: #80CFFF;       /* info, income, selection */
  --color-accent-foreground: #111111;
  --color-success: #A9E98A;
  --color-success-foreground: #111111;
  --color-warning: #FFE45C;
  --color-warning-foreground: #111111;
  --color-danger: #FF6B6B;
  --color-danger-foreground: #111111;
  --color-muted: #F2EFE6;        /* subtle fills */
  --color-muted-foreground: #57534E;
}
```

**Dark theme** (`[data-theme="dark"]`, FR-SET-003): background `#111111`, surface `#1C1C1C`, foreground `#FFFDF5`, border `#FFFDF5`, muted `#2A2A2A`, muted-foreground `#B8B2A7`; accents keep their hues (ink text on accents stays ink). Shadows use `#FFFDF5` in dark mode. Charts re-read tokens; no hardcoded chart colors.

**Financial semantics:** income → `accent` (blue) + `trending-up` icon; expense → `secondary` (pink) + `trending-down` icon; transfer → `muted` + `arrow-left-right` icon; positive/on-track → `success`; warning → `warning`; over/critical → `danger`. Category colors: assigned from the 6 accent hues via token keys (`yellow|pink|blue|green|red|ink-on-muted`), stored as token key not hex.

## 6. Typography

- **Display:** Space Grotesk (500/700) - headings, page titles, all financial numbers. Load via `next/font/google`, CSS var `--font-display`.
- **Body/UI:** DM Sans (400/500/700) - everything else. Var `--font-body`.
- **Inter is forbidden.** No other families without updating this doc.
- Financial numbers: Space Grotesk 700, `font-variant-numeric: tabular-nums`, locale-formatted (PRD §15.1). Negative amounts prefixed `−` (minus sign U+2212) with danger color + icon where status-bearing.

## 7. Typography Hierarchy

| Role | Font | Size/line-height | Weight | Use |
|------|------|------------------|--------|-----|
| `display` | Space Grotesk | 48/1.1 (mobile 36/1.1) | 700 | Survival Mode daily limit, total balance hero |
| `money-lg` | Space Grotesk | 32/1.2 (mobile 28/1.2) | 700 | Card headline amounts |
| `h1` | Space Grotesk | 32/1.2 (mobile 26/1.2) | 700 | Page titles |
| `h2` | Space Grotesk | 24/1.3 | 700 | Section titles |
| `h3` | Space Grotesk | 20/1.4 | 500 | Card titles |
| `body` | DM Sans | 16/1.5 | 400 | Default |
| `body-strong` | DM Sans | 16/1.5 | 700 | Emphasis, table headers |
| `small` | DM Sans | 14/1.45 | 400/500 | Labels, meta, chips |
| `caption` | DM Sans | 12/1.4 | 500 | Timestamps, legal only |

Minimum UI text 12px; interactive text ≥ 14px. Uppercase only for chips/labels with `letter-spacing: 0.04em`.

## 8. Border System

- `--border-default: 2px solid var(--color-border)` - inputs, cards, buttons, chips, tables.
- `--border-emphasis: 3px solid var(--color-border)` - hero cards, dialogs, FAB, active nav item.
- `--border-dashed: 2px dashed var(--color-border)` - empty states, drop zones.
- No 1px borders anywhere; no borderless interactive elements (except inline text links, which are underlined 2px).

## 9. Shadow System (solid offset only, zero blur)

| Token | Value | Use |
|-------|-------|-----|
| `--shadow-sm` | `2px 2px 0 0 var(--color-border)` | Chips, small controls |
| `--shadow-md` | `4px 4px 0 0 var(--color-border)` | Cards, buttons (default) |
| `--shadow-lg` | `6px 6px 0 0 var(--color-border)` | Hover raise, popovers |
| `--shadow-xl` | `8px 8px 0 0 var(--color-border)` | Dialogs, sheets |
| `--shadow-none` | `0 0 0 0` | Pressed state |

Blur, glow, and `rgba` shadows are forbidden. In dark mode `--color-border` flips to `#FFFDF5`, so shadows flip automatically.

## 10. Radius Scale

`--radius-none: 0` (tables, progress bars, banners) · `--radius-sm: 4px` (inputs, buttons, chips, cards) · `--radius-md: 8px` (dialogs, sheets, hero cards) · `--radius-full: 9999px` (avatar dots, FAB only). Nothing else; no per-component improvisation.

## 11. Spacing Scale (4px base)

`space-1: 4 · 2: 8 · 3: 12 · 4: 16 · 5: 20 · 6: 24 · 8: 32 · 10: 40 · 12: 48 · 16: 64`.
Roles: inline gap 8 · form field gap 16 · card padding 20 (mobile 16) · card grid gap 16 (desktop 24) · section spacing 32 · page margins: desktop 32, tablet 24, mobile 16 · dialog padding 24 (mobile 16).

## 12. Grid

Desktop content: 12-column grid, 24px gutters, max content width **1200px**, centered. Home spans: hero balance 7 cols + Survival Mode card 5 cols; stat trio 4/4/4; category chart 7 + budgets 5; goals 5 + recent transactions 7. Tablet: 8 columns, 16px gutters. Mobile: single column, 16px gutters.

## 13. Responsive Breakpoints (Tailwind defaults)

`sm 640 · md 768 · lg 1024 · xl 1280`. Layout regimes: **mobile < 768** · **tablet 768–1023** · **desktop ≥ 1024**. Support 360px–2560px; no horizontal overflow at 360px (PRD AC-16).

## 14. Desktop Layout (≥ 1024)

Fixed left sidebar **260px**, full height, surface background, 3px right border. Content area: top bar (page title h1 left; period selector + quick-add button right; 64px tall, 2px bottom border) then scrollable content with 32px margins. Sidebar: logo block (yellow sticker, 3px border, shadow-md), nav list (§17), user block at bottom (name + settings + logout).

The sidebar user block includes a 40px circular avatar and the user's name, linked to `/profile`, with logout below. The tablet rail shows the avatar alone with an accessible profile label. A missing or failed photo shows the Lucide `user-round` icon.

## 15. Tablet Layout (768–1023)

Sidebar collapses to **72px icon rail** (icons 24px, labels via tooltip; active item = yellow fill + 3px border). Content margins 24px; dashboard 2-column (hero cards full-width stacked, then pairs). Tables keep horizontal scroll **inside their card** (never page-level).

## 16. Mobile Layout (< 768)

No sidebar. Top bar: page title + context action. **Bottom navigation** fixed, 64px + safe-area inset, surface, 3px top border, 5 slots: Home (`layout-dashboard`), Transactions (`arrow-left-right`), center **FAB slot**, Survival (`life-buoy`), More (`menu`). FAB: 56×56 yellow circle-ish (`radius-full`), 3px border, shadow-md, `plus` icon 28px, raised −16px above the bar; opens quick-add bottom sheet. "More" opens a full-screen menu sheet listing remaining nav items + settings. Content bottom padding 96px so nothing hides behind the bar. Forms and detail views are full-screen sheets; cards single column; tables render as transaction card lists (§23).

Every authenticated app page shares a sticky mobile header with the Dompetin wordmark on the left and a 44px circular profile link on the right. Page titles and actions remain in the content below this header. The avatar opens `/profile`; forms and dialogs render above the header.

## 17. Navigation

Full product nav (PRD §11), Lucide icons:

| Item | Icon | Route | Ships in |
|------|------|-------|----------|
| Home | `layout-dashboard` | `/dashboard` | MVP |
| Transactions | `arrow-left-right` | `/transactions` | MVP |
| Accounts | `wallet` | `/accounts` | MVP |
| Budgets | `piggy-bank` | `/budgets` | MVP |
| Goals | `target` | `/goals` | MVP |
| Survival Mode | `life-buoy` | `/pkl` | MVP |
| Analytics | `chart-column` | `/analytics` | Phase 2 |
| Bills | `receipt` | `/bills` | Phase 2 |
| Reports | `file-down` | `/reports` | Phase 2 |
| Calendar | `calendar-days` | `/calendar` | Phase 3 |
| Debts | `handshake` | `/debts` | Phase 3 |
| Settings | `settings` | `/settings` | MVP (sidebar bottom / More sheet) |

Nav is generated from one config module with a `phase` flag; unshipped items are **not rendered** (no "coming soon" stubs). Active item: yellow fill, 3px border, shadow-sm, icon + bold label. Inactive: transparent, 2px transparent border (no layout shift on activation), hover → muted fill. Keyboard: full tab order, `aria-current="page"`.

Settings uses one vertical menu of collapsible sections on all screen sizes, with a 2px border and dividers. Each row has a Lucide icon, title, short description and chevron; the open row uses muted fill and a yellow icon block. Forms appear below their row, with only one section open at a time. The delete-account row uses a red icon block and keeps its typed confirmation inside the collapsed content.

Personal details and photo controls live on `/profile`, separate from the App preferences section in Settings. The profile page uses the shared form primitives, a 96px avatar and stacked sections for photo and personal details. The avatar is the photo picker: hover or keyboard focus reveals a centered Lucide pencil on a translucent ink overlay, while touch devices keep the overlay visible. Selecting a file uploads it immediately. Show a busy indicator during upload and inline success/error feedback. Do not render separate photo save/remove buttons or a visible file input.

## 18. Home Layout

Order (top→bottom): (1) hero row — **Total Balance** card (yellow, emphasis border, `display` number, per-currency subtotals when N/A) + **Survival Mode card** (surface, safe-to-spend `money-lg`, days-to-income chip, selected context, status chip, link). (2) Stat trio — Income (blue block), Expenses (pink block), Net (green/red by sign, icon + label). (3) Category breakdown (top 6 + Other) + Budget progress list. (4) Goals overview + Recent transactions (5 rows). Period selector: segmented preset chips + custom range popover; selection reflected in URL search param. Every card header links to its feature page (`arrow-up-right` icon). Empty states per §29.

## 19. Transaction Design

**Row/card anatomy:** category icon in 40×40 color block (2px border, radius-sm) · description (body-strong, falls back to category name) + meta line (account · date · merchant, small muted) · amount right-aligned (`money` styling 18px, tabular): income prefixed `+` with blue chip icon `trending-up`; expense prefixed `−` pink `trending-down`; transfer `arrow-left-right` muted with "A → B" meta. Type is always encoded by icon + sign, not color alone.

**Quick-add dialog/sheet:** type segmented control (Expense default / Income / Transfer); amount input first, auto-focused, `inputmode="decimal"`, display 32px Space Grotesk; category chip grid (icon + label, 2 rows scrollable, last-used preselected); account select; date field (defaults today); optional description collapse ("Add note"). Transfer mode: category grid replaced by from/to account selects. Save button full-width primary; `Enter` submits. Mobile: bottom sheet, amount keypad-friendly; desktop: 480px centered dialog. Refund entry: expense mode toggle "Refund" → amount entered positive, stored negative (PRD §15.4), optional original-transaction picker.

**Detail sheet:** all fields, linked records (refund original, recurring rule, bill payment), Edit + Delete actions; delete requires confirm dialog naming the amount.

## 20. Forms

Labels above inputs (small, body-strong). Inputs: 44px min height, surface, 2px border, radius-sm, 16px padding-x; focus: `outline: 3px solid var(--color-accent); outline-offset: 2px` (border stays ink). Error: border danger + message below with `circle-alert` icon 14px, `aria-describedby` wired; error summary at top on submit failure. Selects/popovers styled identically. Segmented controls: 2px border container, active segment yellow fill + 2px internal border. Checkbox/radio: 20px box, 2px border, checked = ink fill + white check (accent surfaces use ink check). Disabled: muted fill, muted-text, no shadow, `cursor-not-allowed`. Money inputs show currency symbol prefix block (muted fill, 2px right border).

Login and registration password fields start masked and use the shared PasswordInput with a trailing Lucide eye button. The 44×44px button toggles visibility without changing the value or submitting the form, uses translated show/hide labels, and supports keyboard activation. Registration keeps its minimum-length hint visible and shows a read-only unchecked square for 1–7 characters or a checked square from 8 characters onward. Empty input shows no square. Link the hint to the input and announce requirement changes politely to assistive technology.

Language selectors use the shared labeled Select with the autonyms “Bahasa Indonesia” and “English”, without flag icons. Place the selector above the form fields on onboarding and at the start of App preferences in Settings. Apply the selection immediately and show an inline error if saving fails. Keep number/date locale as a separate preference with explanatory text. Login and registration default to Indonesian for new users and do not show a language selector. Translated labels and buttons may wrap while keeping tap targets at least 44px tall. Check long Indonesian labels at 360px. Common Indonesian terms: Accounts → Dompet, Income → Pemasukan, Expenses → Pengeluaran, Budgets → Anggaran, Savings goals → Target tabungan, Expected income → Perkiraan pemasukan berikutnya. Keep stored names and notes in the user's original wording.

## 21. Buttons

| Variant | Fill | Text | Border | Shadow |
|---------|------|------|--------|--------|
| Primary | `primary` (yellow) | ink | 2px ink | md |
| Secondary | surface | ink | 2px ink | md |
| Accent | `accent` (blue) | ink | 2px ink | md |
| Danger | `danger` (red) | ink | 2px ink | md |
| Ghost | transparent | ink | 2px transparent | none |
| Icon | surface | ink | 2px ink | sm |

Sizes: `sm` 36px h / 12px pad-x (non-touch contexts only) · `md` 44px h / 16px pad-x, 16px label body-strong · `lg` 52px h / 24px pad-x. All touch-context buttons ≥ 44×44. States: hover → translate(−2px,−2px) + shadow-lg; active/pressed → translate(2px,2px) + shadow-none; focus → accent outline (§20); loading → inline spinner replaces leading icon, label stays, button disabled; disabled → muted, no transform. Destructive actions always Danger variant + confirm dialog.

## 22. Cards

Surface, 2px border, radius-sm, shadow-md, padding 20 (mobile 16). **Hero card**: primary fill, 3px border, radius-md, shadow-lg. **Stat card**: accent fill per §18. Card title row: h3 + optional action link. Cards are not nested (no card-in-card); lists inside cards use 2px divider lines. Clickable cards: whole-card link, hover raise (§21), focus outline on card.

## 23. Tables (desktop) / Card lists (mobile)

Desktop: full-width inside card, radius-none header row (muted fill, 2px bottom border, uppercase small labels), row height 56px, 2px row dividers, hover muted fill, sortable headers with `chevron-up/down` icon + `aria-sort`. Amount column right-aligned tabular. Sticky header within scrollable card. Pagination footer: cursor "Load more" button + result count (PRD FR-TRANS-005). Mobile (< 768): same data as transaction cards (§19), never a squeezed table. TanStack Table (P1) powers sorting/filter state; styling stays as specified here.

## 24. Dialogs

Centered (desktop): max-width 480px (forms) / 400px (confirms), surface, **3px border**, radius-md, shadow-xl, padding 24. Overlay: `#111111` at 60% opacity (flat, no blur). Title h2 + close icon button top-right. Focus trapped, `Esc` closes, focus restored on close, `aria-modal`. Mobile: **bottom sheet** - full width, radius-md top corners only, 3px border (no bottom), drag handle bar, max-height 90dvh, scrollable body, sticky footer actions. Confirm dialogs: danger icon block, explicit consequence text, Cancel (secondary) + Confirm (danger/primary).

## 25. Popovers & Menus

Surface, 2px border, radius-sm, shadow-lg, padding 8; items 44px min height, hover muted fill; active item yellow fill. Date-range picker popover: preset list + two date inputs. Dropdown menus (More, row actions): same styling, `menu`/`menuitem` roles, arrow-key navigation.

## 26. Charts (Recharts, lazy-loaded client components)

Flat fills from semantic tokens; bars have 2px ink stroke; line charts 3px ink-toned strokes with accent-colored dots; **no gradients, no area opacity stacks, no smooth glow**. Axes: DM Sans 12px muted-text; gridlines dashed ink 20% opacity; tooltip = surface card, 2px border, shadow-md, tabular numbers. Category colors = category token colors. Every chart: `role="img"` + `aria-label` summary + visually-hidden data table (or visible "View data" toggle). Max 6 slices + "Other"; donut thickness ≥ 24px with ink separators. Empty → §29 empty state, never an empty axis frame.

## 27. Budget Progress

Progress bar: 24px tall track, surface, 2px ink border, radius-none; fill flat color by status: on-track `success`, warning `warning`, high `warning` + diagonal stripe pattern (CSS repeating-linear-gradient in ink 15% - pattern, not color gradient), over `danger` fill capped at 100% with overflow badge "+Rp X over". Above bar: category icon + name left, `spent / amount` right (tabular). Below: utilization % + status chip. Thresholds markers at 75/90% as 2px ink ticks. All values from domain module (PRD §15.6) - no local math.

## 28. Financial Status Indicators

Chip anatomy: 32px min height (44px touch when interactive), 2px border, radius-sm, shadow-sm, icon 16px + uppercase small label. Mapping (icon + label + fill):

| Status | Icon | Label | Fill |
|--------|------|-------|------|
| on-track / safe | `circle-check` | ON TRACK | success |
| warning (≥75%) | `triangle-alert` | WARNING | warning |
| high (≥90%) | `flame` | HIGH | warning + stripes |
| over / critical | `octagon-alert` | OVER / CRITICAL | danger |
| at-risk (PKL) | `timer` | AT RISK | danger |
| over-today (PKL) | `calendar-x` | OVER TODAY | warning |
| income | `trending-up` | INCOME | accent |
| expense | `trending-down` | EXPENSE | secondary |
| transfer | `arrow-left-right` | TRANSFER | muted |
| paid | `check-check` | PAID | success |
| overdue | `alarm-clock` | OVERDUE | danger |
| N/A conversion | `circle-help` | N/A | muted |

Same mapping everywhere (dashboard, budgets, PKL, bills). Never color-only.

## 29. Empty States

Container: dashed 2px border, radius-sm, muted fill, centered, padding 32. Anatomy: 48px Lucide icon in yellow block (2px border) → h3 title → one-line explanation → primary CTA. Examples: dashboard no accounts "Add your first wallet" (`wallet`); no transactions "Record your first expense" (`plus`); no budget "Set a monthly budget" (`piggy-bank`); PKL no income date "When does your next money arrive?" (`calendar-clock`); analytics "Not enough data yet" (`chart-column`); search no results "No matches - clear filters" (`search-x`, secondary CTA). True zero (no expenses this month) shows Rp0 values, not an empty state (PRD §25).

## 30. Loading States

Skeletons: muted fill blocks, radius-sm, **opacity pulse** (1 → 0.6 → 1, 1.2s) - no gradient shimmer. Match final geometry: hero number block 48px tall, rows 56px, chart block 240px. Route-level `loading.tsx` per page. Buttons: inline spinner (§21). Never block the whole page for a partial update.

## 31. Error States

Field errors §20. Toast: bottom-right desktop / above bottom nav mobile, surface, 2px border, shadow-lg, icon block (danger red / success green), message + dismiss, 6s auto-dismiss, `role="status"` (errors `role="alert"`). Route error boundary: poster-style card "Something went wrong" (`construction` icon) + Retry button; not-found: "Nothing here" + back link (identical for missing/foreign records).

## 32. Accessibility

Normative requirements: PRD §23. Implementation specifics: focus outline 3px accent offset 2 (never removed); skip-to-content link; landmarks `nav/main/aside`; heading order h1→h2→h3 per page; icon-only buttons have `aria-label`; charts §26; status chips §28; tap targets ≥ 44×44 (chip visual 32px allowed only when non-interactive); `prefers-reduced-motion` → all transforms/pulses off; dialogs/sheets §24; color contrast per §4–5 (AA verified for both themes).

## 33. Motion Guidelines

Transform/opacity only, 150ms `ease-out` (hover/press), 200ms for sheet/dialog enter (translate-y 16px → 0 + opacity), 120ms exit. No decorative loops, no parallax, no animated counters on money (numbers change instantly - accuracy over theater). Skeleton pulse is the only looping animation. All motion disabled under reduced motion.

## 34. Icon Guidelines

Lucide React only; no emoji as icons, no custom SVG when a Lucide icon exists. Sizes: 16 (chips/inline) · 20 (buttons/nav mobile) · 24 (nav/actions) · 28 (FAB) · 48 (empty states). Stroke width 2 (default); 2.5 for ≤ 16px. Icons are `aria-hidden` when paired with text labels. Category icons stored as Lucide names (PRD §15.10), rendered via a single icon-map module.

## 35. Component Design Specifications (inventory)

Build as reusable primitives in `components/ui/`: `Button`, `IconButton`, `Card` (+`HeroCard`, `StatCard`), `MoneyText` (formats via domain formatter, tabular, never truncates - wraps or steps down one type scale level at 360px), `Input`, `MoneyInput`, `Select`, `SegmentedControl`, `DatePicker`, `Chip`, `StatusChip` (§28 mapping), `ProgressBar` (§27), `Dialog`, `Sheet`, `Popover`, `Menu`, `Toast`, `Skeleton`, `EmptyState`, `DataTable`, `TransactionRow`, `NavSidebar`, `NavRail`, `BottomNav`, `Fab`, `PeriodSelector`, `ChartCard` (§26 wrapper). Feature components compose these; no feature re-implements a primitive. shadcn/ui may seed Dialog/Popover/Select/Toast behavior (accessibility plumbing) but **must be restyled to this spec** - default shadcn appearance (soft shadows, rounded-lg, neutral grays) must not survive.

## 36. Implementation Guidelines

- Tailwind 4 `@theme` tokens in `app/globals.css` (§5); fonts via `next/font/google` in root layout (§6). No inline hex anywhere outside the token file.
- Component variants via `class-variance-authority` (or equivalent typed variant map); no ad-hoc one-off styling of primitives.
- Server components render layout/data; client components: forms, dialogs, charts, nav interactions, period selector. Chart lib lazy-loaded (`next/dynamic`).
- Dark theme = token swap on `data-theme`; components must not branch on theme.
- Verify against this doc before reporting UI work done: borders 2/3px, shadows solid, radius from scale, spacing 4px multiples, fonts correct, statuses icon+label, 360px no-overflow, keyboard path works.

## 37. Public Landing Page

The public `/` route extends the existing neo-brutalist identity. Use a compact wordmark/navigation, a two-column hero led by “Hari ini, aman belanja berapa?”, and a yellow Survival Mode preview. The hero uses the existing display scale (36px mobile, 48px desktop); the registration action precedes the preview on mobile. Visitors browse in everyday mobile and desktop conditions, so the landing uses the default light paper background and high-contrast ink text.

Sequence: hero, short benefit strip, yellow calculation explanation, accounts/budgets/goals demonstrations, three setup steps, native FAQ disclosures, closing yellow action and footer. Use blue for budgets and pink for goals while retaining the shared financial status semantics. Every financial demonstration carries a sample label and uses the existing domain functions. The sample scenario is separate from authenticated data. Reuse button styling for navigation links; preserve reduced-motion support and 44px tap targets. Signed-in actions lead to `/dashboard`. Support Indonesian and English without adding a landing language selector.

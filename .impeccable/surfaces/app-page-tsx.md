---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: []
---

# Public landing page

Mode: Persuade. Primary target: app/page.tsx. Related targets: components/landing/, app/(app)/dashboard/page.tsx, proxy.ts.

The user approved a public landing page at /, an authenticated dashboard at /dashboard, and daily spending guidance as the primary message. Build directly from the approved written composition. Use existing tokens, components, and typography; no external image generation is needed for the product demonstrations.

## Direction contract

THESIS: Answer “Hari ini, aman belanja berapa?” through a readable Survival Mode demonstration, then explain why the number is useful.

OWN-WORLD: Inherit DESIGN.md: paper background, yellow primary fields, pink expenses/goals, blue accounts/income, green safe status, ink borders and solid shadows. Space Grotesk display and DM Sans body.

STORY: Understand the daily allowance, inspect the sample calculation, discover accounts/budgets/goals, then create an account. Returning users open the dashboard.

FIRST VIEWPORT: A compact wordmark/navigation sits above an asymmetric two-column hero. The left carries the large question, supporting copy and primary registration link. The right is a yellow Survival Mode preview showing Rp30.000 safe today, Rp50.000 daily limit and Rp20.000 spent. Mobile puts the action before the preview. Every demonstration is labeled as sample data.

FORM: seed: none (pinned). The user approved “sekarang build” after the written composition, public / and /dashboard routing, daily-spending emphasis, feature sequence, FAQ, and closing action.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Delivery

Use server-rendered content and native disclosures. Keep all demo values isolated from authenticated data. Translate all copy with existing i18n. Move login/onboarding redirects, Home links, mobile navigation and dashboard period controls together. Keep application routes session-protected. Check types, lint, unit tests, build, desktop/mobile rendering, FAQ, links and authentication redirects.

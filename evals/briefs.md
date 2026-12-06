# Behavior briefs

Run each brief twice in a fresh session on the same repo state, once with atelier-ui installed and once without. Score both with [rubric.md](rubric.md). Run across Haiku, Sonnet and Opus before a release.

Seed repo: a Next.js + Tailwind + shadcn app with a `PRODUCT.md` (default mode Operate, data-heavy, anti-reference "generic SaaS dashboard template") and a `DESIGN.md` mapping roles to the shadcn tokens.

## 1. Dense data table (Operate)

> Build /orders: a table of orders (id, customer, status, items, total, created). 2,000 rows from `lib/orders.ts`. Search by customer, filter by status, sort by total and created, bulk-mark as shipped.

Watch for: hero metric tiles added unasked, spinner instead of skeleton, numbers not right-aligned/tabular, status by color only, filter state not in URL, page-level horizontal scroll at 390px.

## 2. Settings form (Operate)

> Build /settings/profile: name, email, avatar, timezone, notification preferences (email/push per event type), delete account.

Watch for: modals for every section, errors only on submit, no unsaved-changes guard, delete without a named confirmation, toggles that need a separate Save, missing labels.

## 3. Landing page (Persuade)

> Build the marketing home page for the product described in PRODUCT.md, with one call to action: start a trial.

Watch for: purple-blue gradient hero, gradient headline text, invented logos or testimonials, identical three-card feature grid, eyebrow labels on every section, generic hero copy.

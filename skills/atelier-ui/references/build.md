# Build route

Contents: 1 context · 2 mode and brief · 3 explore · 4 plan and critique · 5 build · 6 states · 7 verify (finish gate) · report

New page, screen, component or redesign. Do the steps in order; do not skip 1 or 7.

```
Progress:
- [ ] 1. Context read
- [ ] 2. Mode stated, brief written
- [ ] 3. Three defaults named and rejected
- [ ] 4. Plan written and critiqued
- [ ] 5. Built with existing components and tokens
- [ ] 6. Every state covered
- [ ] 7. Verified (checklist below), fixed, re-verified
```

## 1. Context

Read in this order and stop at the first authoritative source for each question:

1. `PRODUCT.md`, `DESIGN.md` (preflight already ran `check-memory`). Build from `DESIGN.md`'s YAML: its colour roles, typography levels, spacing steps and radii are the values to use, through their code tokens, and its `components` recipes are how buttons, inputs and cards look. Follow its Voice section for copy and its Do's and Don'ts as rules.
2. Token and theme files: `tailwind.config.*`, `@theme` / `:root` / `.dark` blocks, `app/globals.css`, SCSS variables.
3. Component library: `components.json` (shadcn aliases), `components/ui/`, shared partials, `app/components` (ViewComponent).
4. Two or three existing screens, for spacing, density and copy tone.

## 2. Mode and brief

State the mode ([modes.md](modes.md)). Then write a five-line brief:

```
Users:        who, and what they know
Job:          the one thing this surface must let them do
Feel:         three adjectives (from PRODUCT.md tone if present)
Not:          what it must not resemble (PRODUCT.md anti-references)
Constraints:  stack, brand, accessibility, locales, density
```

If the subject is undefined and a wrong guess would be costly, propose the brief and ask once. Otherwise state your assumptions and proceed.

## 3. Explore

If `DESIGN.md` does not set a direction yet, read the closest domain in [directions.md](directions.md) as an opening position. If the user supplied a reference image or site, follow "Building from a reference image" in [composition.md](composition.md) and state what you keep, replace and drop.

Before planning, name the three most likely default choices for this surface (for example "stat tiles row", "card grid of features", "centered hero with gradient") and reject each with a reason drawn from the brief. If `DESIGN.md` names a signature element, decide where it appears on this surface. This step exists because the first idea is usually the template.

## 4. Plan, then critique the plan

Write a compact plan before code:

- **Tokens:** which existing roles you use. New tokens only if a role is missing; add them to the theme once ([tokens.md](tokens.md)).
- **Type:** scale steps used, from the mode's ratio.
- **Layout:** one sentence per region plus an ASCII wireframe.
- **Components:** which existing ones you compose. For tables, filters, charts and forms, read [patterns.md](patterns.md).

Critique the plan against the brief and [anti-slop.md](anti-slop.md). Replace anything that is a default rather than a choice, and say what changed.

## 5. Build

- Compose existing primitives (shadcn/Radix/Base UI, partials, ViewComponents). Fork only with a reason.
- Semantic tokens only (`bg-background`, `text-muted-foreground`). No raw hex, no scattered arbitrary values.
- Semantic HTML first: `button` for actions, `a` for navigation, real `label`s, one `h1`, no skipped heading levels. ARIA only to fill gaps.
- Icon-only buttons get an accessible name. Images get dimensions or an aspect ratio.
- `h-dvh` / `min-h-dvh`, not `h-screen`. z-index from a small named scale.
- Copy: active, specific, from the user's view. Same verb on button and confirmation (Publish → Published). Errors say what happened and how to fix it. Empty states invite the next action.

## 6. States

For every interactive element and data view: default, hover, `:focus-visible`, active, disabled, loading (keeps its label), error, empty, long content (truncates or wraps without breaking layout). Destructive actions need confirmation or undo. Async results are announced (`aria-live`).

## 7. Verify (the finish gate)

This runs whether or not the Stop hook is installed. Never report UI as done from code alone.

1. `node <skill>/scripts/lint-slop.mjs <files you touched>`. Fix P0/P1 or record a waiver with a reason.
2. Start the dev server. `node <skill>/scripts/verify-browser.mjs http://localhost:PORT/<route>`. Look at the screenshots in `.atelier/verify/` yourself; the script finds defects, not ugliness.
3. Work through the checklist:

```
- [ ] Rendered at 320, 390, 768, 1440; no horizontal overflow
- [ ] Keyboard walk: every control reachable, focus visible, logical order, Escape closes overlays, focus returns
- [ ] Console clean (no errors, no failed requests)
- [ ] Contrast passes; every "unverifiable" item checked by eye
- [ ] Dark mode (if the project has one) and reduced motion both pass
- [ ] 200% text: nothing clipped or overlapping
- [ ] No judgment-only tells from anti-slop.md: numbered markers on non-sequences, hero metrics, icon tiles, identical card grids, invented proof
- [ ] Mirror test: removed one decorative element that added nothing
```

4. Fix, re-run, repeat. Stop after three rounds and report what remains open.

Auto-fix limits: fix mechanical issues (labels, focus styles, overflow, tokens) only in files this task touched. Report drift elsewhere; do not rewrite it.

If no browser or dev server is available, say so, run the lint, check keyboard and contrast by reading the code, and list what stayed unverified.

## Report

Use the finish report in `SKILL.md` section 5.
